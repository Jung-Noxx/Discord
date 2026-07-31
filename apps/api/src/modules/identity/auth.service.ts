import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { encrypt } from '../../common/crypto/crypto.util';
import { generateSlug } from '../../common/utils/slug.util';

/** Discord OAuth2 토큰 엔드포인트 응답 */
interface DiscordTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
}

/** Discord GET /users/@me 응답 (필요한 필드만) */
interface DiscordUserResponse {
  id: string;
  username: string;
  discriminator?: string;
  global_name?: string | null;
  avatar?: string | null;
  email?: string | null;
}

/** 콜백 처리 결과 — 세션 발급에 필요한 최소 정보 */
export interface LoginResult {
  userId: string;
  orgIds: string[];
}

const DISCORD_API_BASE = 'https://discord.com/api';
const DISCORD_API_TIMEOUT_MS = 10_000;

/**
 * 인증 서비스 — Discord OAuth2 Authorization Code 흐름 처리 (기획서 §15).
 * - Discord Access/Refresh Token은 애플리케이션 레벨로 암호화해 저장한다 (서버에서만 사용).
 * - 토큰·코드 등 비밀 값은 로그에 남기지 않는다 (NFR-007).
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Discord authorize URL을 만든다 (scope: identify guilds) */
  buildAuthorizeUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.requiredEnv('DISCORD_CLIENT_ID'),
      redirect_uri: this.requiredEnv('DISCORD_REDIRECT_URI'),
      response_type: 'code',
      scope: 'identify guilds',
      state,
    });
    return `${DISCORD_API_BASE}/oauth2/authorize?${params.toString()}`;
  }

  /**
   * OAuth 콜백 처리: 코드 교환 → 프로필 조회 → User/DiscordAccount upsert →
   * 첫 로그인이면 개인 조직 자동 생성.
   */
  async handleCallback(code: string): Promise<LoginResult> {
    const tokens = await this.exchangeCode(code);
    const discordUser = await this.fetchDiscordUser(tokens.access_token);
    return this.upsertIdentity(discordUser, tokens);
  }

  /** 인증 코드를 토큰으로 교환한다 */
  private async exchangeCode(code: string): Promise<DiscordTokenResponse> {
    const body = new URLSearchParams({
      client_id: this.requiredEnv('DISCORD_CLIENT_ID'),
      client_secret: this.requiredEnv('DISCORD_CLIENT_SECRET'),
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.requiredEnv('DISCORD_REDIRECT_URI'),
    });

    let res: Response;
    try {
      res = await fetch(`${DISCORD_API_BASE}/oauth2/token`, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body,
        signal: AbortSignal.timeout(DISCORD_API_TIMEOUT_MS),
      });
    } catch (error) {
      // 네트워크/타임아웃 — 코드·토큰은 로그에 남기지 않는다
      this.logger.error(`Discord 토큰 교환 요청 실패: ${(error as Error).message}`);
      throw this.discordApiError('Discord 토큰 교환에 실패했습니다. 잠시 후 다시 시도해 주세요.');
    }
    if (!res.ok) {
      this.logger.error(`Discord 토큰 교환 실패 (HTTP ${res.status})`);
      throw this.discordApiError('Discord 토큰 교환에 실패했습니다. 잠시 후 다시 시도해 주세요.');
    }
    return (await res.json()) as DiscordTokenResponse;
  }

  /** Discord 사용자 프로필을 조회한다 */
  private async fetchDiscordUser(accessToken: string): Promise<DiscordUserResponse> {
    let res: Response;
    try {
      res = await fetch(`${DISCORD_API_BASE}/users/@me`, {
        headers: { authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(DISCORD_API_TIMEOUT_MS),
      });
    } catch (error) {
      this.logger.error(`Discord 프로필 조회 요청 실패: ${(error as Error).message}`);
      throw this.discordApiError('Discord 사용자 정보 조회에 실패했습니다. 잠시 후 다시 시도해 주세요.');
    }
    if (!res.ok) {
      this.logger.error(`Discord 프로필 조회 실패 (HTTP ${res.status})`);
      throw this.discordApiError('Discord 사용자 정보 조회에 실패했습니다. 잠시 후 다시 시도해 주세요.');
    }
    return (await res.json()) as DiscordUserResponse;
  }

  /** User/DiscordAccount를 upsert하고, 첫 로그인이면 개인 조직을 만든다 */
  private async upsertIdentity(
    discordUser: DiscordUserResponse,
    tokens: DiscordTokenResponse,
  ): Promise<LoginResult> {
    const tokenExpiresAt = new Date(Date.now() + tokens.expires_in * 1000);
    const tokenFields = {
      accessTokenCiphertext: encrypt(tokens.access_token),
      refreshTokenCiphertext: encrypt(tokens.refresh_token),
      tokenExpiresAt,
    };
    const profileFields = {
      username: discordUser.username,
      discriminator: discordUser.discriminator ?? null,
      avatar: discordUser.avatar ?? null,
    };
    const displayName = discordUser.global_name ?? discordUser.username;

    const existing = await this.prisma.client.discordAccount.findUnique({
      where: { discordId: discordUser.id },
      include: { user: { include: { memberships: true } } },
    });

    let userId: string;
    let orgIds: string[];

    if (existing) {
      // 기존 계정: 프로필·토큰 갱신
      userId = existing.userId;
      await this.prisma.client.discordAccount.update({
        where: { id: existing.id },
        data: { ...profileFields, ...tokenFields },
      });
      await this.prisma.client.user.update({
        where: { id: userId },
        data: {
          displayName,
          // Discord가 이메일을 제공한 경우에만 갱신한다
          ...(discordUser.email ? { email: discordUser.email } : {}),
        },
      });
      orgIds = existing.user.memberships.map((m) => m.organizationId);
    } else {
      // 첫 로그인: User + DiscordAccount 생성 (Discord 이메일이 없을 수 있으므로 null 허용)
      const user = await this.prisma.client.user.create({
        data: {
          email: discordUser.email ?? null,
          displayName,
          discordAccounts: {
            create: { discordId: discordUser.id, ...profileFields, ...tokenFields },
          },
        },
      });
      userId = user.id;
      orgIds = [];
    }

    // 소속 조직이 하나도 없으면 개인 조직을 자동 생성한다
    if (orgIds.length === 0) {
      const org = await this.prisma.client.organization.create({
        data: {
          name: `${displayName}의 조직`,
          slug: generateSlug(displayName),
          memberships: { create: { userId, role: 'owner' } },
        },
      });
      orgIds = [org.id];
    }

    return { userId, orgIds };
  }

  /** GET /me — 사용자 프로필과 소속 조직 목록을 반환한다 */
  async getMe(userId: string) {
    const user = await this.prisma.client.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          where: { organization: { deletedAt: null } },
          include: { organization: true },
          orderBy: { organization: { createdAt: 'asc' } },
        },
      },
    });
    if (!user) {
      // 세션은 유효하지만 사용자가 삭제된 경우
      return null;
    }
    return {
      user: { id: user.id, email: user.email, displayName: user.displayName },
      organizations: user.memberships.map((m) => ({ ...m.organization, role: m.role })),
    };
  }

  private requiredEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
      throw new Error(`${name} 환경 변수가 설정되지 않았습니다.`);
    }
    return value;
  }

  private discordApiError(message: string): BadGatewayException {
    return new BadGatewayException({ code: 'DISCORD_API_ERROR', message });
  }
}

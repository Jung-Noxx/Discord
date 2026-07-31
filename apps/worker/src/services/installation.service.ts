/**
 * 길드 설치(Installation) 해석 서비스.
 *
 * GuildInstallation은 길드(Snowflake)를 NullOps 조직(테넌트)에 연결하는 단위다.
 * Phase 1(Collector Alpha)에서는 OAuth 로그인이 없으므로, 설치 시점에
 * 플레이스홀더 조직/사용자를 자동 생성한다.
 *
 * TODO(Phase 2): OAuth 로그인 도입 시 플레이스홀더 조직/사용자를 실제
 * 사용자의 조직과 병합(merge)하는 마이그레이션 경로가 필요하다.
 */
import { prisma, type Prisma, type PrismaClient } from '@nullops/database';
import { getGuild } from '../discord/rest.js';

/** 플레이스홀더 사용자 이메일 도메인 (실제 발송 불가 도메인, 병합 시 식별용) */
const PLACEHOLDER_EMAIL_DOMAIN = 'placeholder.nullops.local';

type Db = PrismaClient;
// @prisma/client 직접 import는 미선언 의존이므로 database 패키지의 Prisma 타입 경유
type GuildInstallationRow = Prisma.GuildInstallationGetPayload<object>;

export interface GuildHint {
  /** 길드명 (모륵면 REST로 조회) */
  name?: string;
  /** 길드 소유자 Discord Snowflake (모륵면 REST로 조회) */
  ownerId?: string;
}

/**
 * guildId로 GuildInstallation을 해석한다.
 * - 이미 있으면 그대로 반환 (멱등 — install 잡 중복 적재 대비)
 * - 없으면 플레이스홀더 User/Organization/Membership과 함께 생성한다
 *
 * 생성 규칙:
 * - 길드 소유자 Discord ID로 연동된 DiscordAccount → User를 찾는다.
 *   (User 모델에는 discordId 필드가 없고 DiscordAccount로 분리되어 있으므로
 *   DiscordAccount 경유로만 조회한다)
 * - 연동 계정이 없으면 플레이스홀더 User를 생성한다 (username은 이후 동기화 시 갱신)
 * - Organization "{길드명} 서버" 생성 + 소유자 멤버십(owner) 생성
 * - GuildInstallation 생성 (status active, scopes [])
 */
export async function resolveInstallation(
  guildId: string,
  organizationId?: string,
  guildHint?: GuildHint,
  db: Db = prisma,
): Promise<GuildInstallationRow> {
  const existing = await db.guildInstallation.findFirst({
    where: { guildId, ...(organizationId ? { organizationId } : {}) },
  });
  if (existing) return existing;

  // 생성에 필요한 길드명/소유자가 없으면 REST로 보충한다
  let name = guildHint?.name;
  let ownerId = guildHint?.ownerId;
  if (!name || !ownerId) {
    const guild = await getGuild(guildId);
    name = name ?? guild.name;
    ownerId = ownerId ?? guild.owner_id;
  }

  // 길드 소유자의 연동 Discord 계정 → 사용자 조회 (없으면 플레이스홀더 생성)
  const discordAccount = await db.discordAccount.findUnique({ where: { discordId: ownerId } });
  const user = discordAccount
    ? await db.user.findUniqueOrThrow({ where: { id: discordAccount.userId } })
    : await db.user.upsert({
        where: { email: `discord+${ownerId}@${PLACEHOLDER_EMAIL_DOMAIN}` },
        update: {},
        create: {
          email: `discord+${ownerId}@${PLACEHOLDER_EMAIL_DOMAIN}`,
          displayName: `Discord 사용자 ${ownerId}`,
        },
      });

  // 플레이스홀더 조직 + owner 멤버십 (slug 유니크 기준 upsert로 멱등성 확보)
  const organization = await db.organization.upsert({
    where: { slug: `guild-${guildId}` },
    update: {},
    create: { name: `${name} 서버`, slug: `guild-${guildId}` },
  });
  await db.organizationMembership.upsert({
    where: { organizationId_userId: { organizationId: organization.id, userId: user.id } },
    update: {},
    create: { organizationId: organization.id, userId: user.id, role: 'owner' },
  });

  return db.guildInstallation.upsert({
    where: { organizationId_guildId: { organizationId: organization.id, guildId } },
    update: { status: 'active', botPresent: true },
    create: {
      organizationId: organization.id,
      guildId,
      installedByUserId: user.id,
      status: 'active',
      botPresent: true,
      scopes: [],
    },
  });
}

/** 봇 제거 처리: status를 uninstalled로, botPresent를 false로 내린다. */
export async function markUninstalled(guildId: string, db: Db = prisma): Promise<number> {
  const result = await db.guildInstallation.updateMany({
    where: { guildId },
    data: { status: 'uninstalled', botPresent: false },
  });
  return result.count;
}

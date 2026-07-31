import { Injectable, NotFoundException } from '@nestjs/common';
import type { CursorPaginationResponse } from '@nullops/contracts';
import { PrismaService } from '../../common/prisma/prisma.service';

/** 길드 목록 항목 (GET /guilds) */
export interface GuildListItem {
  guildId: string;
  name: string | null;
  icon: string | null;
  memberCount: number | null;
  status: string;
  lastSyncAt: string | null;
}

/** 길드 개요 (GET /guilds/:guildId) */
export interface GuildOverview {
  guildId: string;
  name: string | null;
  icon: string | null;
  memberCount: number | null;
  status: string;
  lastSyncAt: string | null;
  counts: {
    roles: number;
    channels: number;
    members: number;
  };
}

/** 멤버 목록 항목 */
export interface MemberListItem {
  discordId: string;
  nickname: string | null;
  joinedAt: string | null;
  timeoutUntil: string | null;
  flags: number;
  lastSeenAt: string | null;
}

/**
 * 상태 레지스트리(State Registry) 서비스.
 * 책임: 현재 Guild/Role/Channel/Member의 최신 상태 조회.
 * Phase 1: 인증 미도입 — 모든 쿼리는 guildId 단위로만 격리한다.
 * TODO(Phase 2): OAuth 도입 후 요청 사용자의 organization_id 스코프로 쿼리를 제한한다 (NFR-003).
 */
@Injectable()
export class StateRegistryService {
  constructor(private readonly prisma: PrismaService) {}

  /** 설치된 길드 목록 — GuildInstallation + GuildCurrent 조인 */
  async listGuilds(): Promise<GuildListItem[]> {
    const installations = await this.prisma.client.guildInstallation.findMany({
      where: { deletedAt: null },
      include: {
        guilds: { where: { deletedAt: null }, take: 1 },
      },
      orderBy: { installedAt: 'asc' },
    });

    return installations.map((installation) => {
      const guild = installation.guilds[0];
      return {
        guildId: installation.guildId,
        name: guild?.name ?? null,
        icon: guild?.icon ?? null,
        memberCount: guild?.memberCount ?? null,
        status: installation.status,
        lastSyncAt: installation.lastSyncAt?.toISOString() ?? null,
      };
    });
  }

  /** 길드 개요 — GuildCurrent + 역할/채널/멤버 수 집계 */
  async getGuildOverview(guildId: string): Promise<GuildOverview> {
    const installation = await this.requireInstallation(guildId);

    const [guild, roleCount, channelCount, memberCount] = await Promise.all([
      this.prisma.client.guildCurrent.findFirst({
        where: { guildId, deletedAt: null },
      }),
      this.prisma.client.roleCurrent.count({ where: { guildId, deletedAt: null } }),
      this.prisma.client.channelCurrent.count({ where: { guildId, deletedAt: null } }),
      this.prisma.client.memberCurrent.count({ where: { guildId, deletedAt: null } }),
    ]);

    return {
      guildId,
      name: guild?.name ?? null,
      icon: guild?.icon ?? null,
      memberCount: guild?.memberCount ?? null,
      status: installation.status,
      lastSyncAt: installation.lastSyncAt?.toISOString() ?? null,
      counts: { roles: roleCount, channels: channelCount, members: memberCount },
    };
  }

  /** 역할 목록 — 소프트 삭제 제외, position 오름차순 */
  async listRoles(guildId: string) {
    await this.requireInstallation(guildId);
    return this.prisma.client.roleCurrent.findMany({
      where: { guildId, deletedAt: null },
      orderBy: { position: 'asc' },
    });
  }

  /** 채널 목록 — 소프트 삭제 제외, position 오름차순 */
  async listChannels(guildId: string) {
    await this.requireInstallation(guildId);
    return this.prisma.client.channelCurrent.findMany({
      where: { guildId, deletedAt: null },
      orderBy: { position: 'asc' },
    });
  }

  /**
   * 멤버 목록 — 커서 페이지네이션 (남부 UUID id를 커서로 사용).
   * limit+1개를 조회해 다음 페이지 존재 여부를 판정한다.
   */
  async listMembers(
    guildId: string,
    cursor: string | undefined,
    limit: number,
  ): Promise<CursorPaginationResponse<MemberListItem>> {
    await this.requireInstallation(guildId);

    const members = await this.prisma.client.memberCurrent.findMany({
      where: { guildId, deletedAt: null },
      orderBy: { id: 'asc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    const hasNext = members.length > limit;
    const page = hasNext ? members.slice(0, limit) : members;

    return {
      items: page.map((member) => ({
        discordId: member.discordId,
        nickname: member.nickname,
        joinedAt: member.joinedAt?.toISOString() ?? null,
        timeoutUntil: member.timeoutUntil?.toISOString() ?? null,
        flags: member.flags,
        lastSeenAt: member.lastSeenAt?.toISOString() ?? null,
      })),
      // 다음 커서는 페이지 마지막 항목의 남부 id (다음 요청의 cursor 파라미터로 사용)
      nextCursor: hasNext ? (page[page.length - 1]?.id ?? null) : null,
    };
  }

  /** 설치 레코드 조회 — 없으면 404 GUILD_NOT_FOUND */
  private async requireInstallation(guildId: string) {
    const installation = await this.prisma.client.guildInstallation.findFirst({
      where: { guildId, deletedAt: null },
    });
    if (!installation) {
      throw new NotFoundException({
        code: 'GUILD_NOT_FOUND',
        message: '해당 Discord 서버가 NullOps에 설치되어 있지 않습니다.',
      });
    }
    return installation;
  }
}

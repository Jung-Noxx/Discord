/**
 * sync 프로세서: 최초 전체 동기화 잡 (기획서 §5.2 절차).
 *
 * 잡 형식: 이름 'collector.sync.requested', 데이터 SyncRequestJob { guildId, organizationId?, reason, requestedBy? }.
 *
 * 멱등성: 모든 쓰기는 @@unique([organizationId, guildId, discordId]) 기준 upsert이므로
 * guildCreate 재시작 캐시 로드로 'install' 잡이 중복 적재되어도 안전하다.
 *
 * 절차:
 * 1. resolveInstallation — 설치 레코드 해석 (없으면 플레이스홀더 조직과 함께 생성)
 * 2. 봇 권한 검사 — 길드 정보 조회 가능 여부로 확인, 실패 시 CollectionFailure + throw
 * 3. 길드/역할/채널/권한 오버라이트 수집 → current 테이블 upsert (source 'rest_sync')
 * 4. 멤버 수집 (GUILD_MEMBERS Intent 미승인 시 'intent_not_approved' 기록 후 계속)
 * 5. 감사 로그 최근 페이지 수집 → AuditEntry upsert + CollectorCursor 갱신
 *    (View Audit Log 권한 없으면 'missing_permission' 기록 후 계속)
 * 6. 이번 실행에 확인되지 않은 기존 레코드는 삭제 이벤트 누락 가능성으로 소프트 삭제
 * 7. installation.lastSyncAt 갱신
 *
 * 초기 스냅샷 자동 생성은 Phase 4 범위이므로 여기서 하지 않는다.
 */
import { QUEUE_NAMES, type SyncRequestJob } from '@nullops/contracts';
import { prisma } from '@nullops/database';
import type { Job } from 'bullmq';
import {
  DiscordApiError,
  getGuild,
  getGuildAuditLogs,
  getGuildChannels,
  getGuildMembers,
  getGuildRoles,
} from '../discord/rest.js';
import { resolveInstallation } from '../services/installation.service.js';
import {
  mapAuditEntry,
  mapChannel,
  mapGuild,
  mapMember,
  mapPermissionOverwrites,
  mapRole,
  type MapContext,
} from '../services/sync-mapper.js';
import { createLoggedProcessor, type JobDataWithGuild } from './common.js';

/** 수집 실패 기록 (부분 실패는 기록만 하고 동기화를 계속하기 위한 용도) */
async function recordFailure(
  ctx: MapContext,
  collectorType: string,
  errorCode: string,
  error: unknown,
): Promise<void> {
  await prisma.collectionFailure.create({
    data: {
      organizationId: ctx.organizationId,
      guildId: ctx.guildId,
      collectorType,
      errorCode,
      errorMessage: error instanceof Error ? error.message : String(error),
      context: { error_code_discord: error instanceof DiscordApiError ? error.code : null },
      occurredAt: new Date(),
    },
  });
}

async function handleSync(job: Job<JobDataWithGuild>): Promise<unknown> {
  const data = job.data as unknown as SyncRequestJob;
  const seenAt = new Date();

  // 1. 설치 해석 (없으면 플레이스홀더 조직/사용자와 함께 생성)
  const installation = await resolveInstallation(data.guildId, data.organizationId);
  const ctx: MapContext = {
    installationId: installation.id,
    organizationId: installation.organizationId,
    guildId: installation.guildId,
    source: 'rest_sync',
    seenAt,
  };
  const log = (msg: string, extra: Record<string, unknown> = {}): void => {
    console.log(
      JSON.stringify({
        service: 'worker',
        level: 'info',
        msg,
        job_id: job.id,
        guild_id: ctx.guildId,
        ...extra,
      }),
    );
  };

  try {
    // 2. 봇 권한 검사 겸 길드 정보 수집 — 봇이 길드에 없거나(404) 접근 불가(403)면 실패
    let guild;
    try {
      guild = await getGuild(ctx.guildId);
    } catch (error) {
      if (error instanceof DiscordApiError && error.status === 404) {
        // 봇이 길드에서 제거된 상태로 판단
        await prisma.guildInstallation.update({
          where: { id: installation.id },
          data: { botPresent: false },
        });
      }
      throw error;
    }
    await prisma.guildCurrent.upsert(mapGuild(guild, ctx));

    // 3. 역할/채널/권한 오버라이트 수집 → upsert (배치 최적화는 후속 과제, 단순 루프 허용)
    const [roles, channels] = await Promise.all([
      getGuildRoles(ctx.guildId),
      getGuildChannels(ctx.guildId),
    ]);
    for (const role of roles) {
      await prisma.roleCurrent.upsert(mapRole(role, ctx));
    }
    for (const channel of channels) {
      const upserted = await prisma.channelCurrent.upsert(mapChannel(channel, ctx));
      // 오버라이트는 채널 단위로 전량 교체 (부분 갱신보다 단순하고 정합성 확보에 유리)
      await prisma.permissionOverwrite.deleteMany({ where: { channelId: upserted.id } });
      const overwrites = mapPermissionOverwrites(
        channel.id,
        channel.permission_overwrites,
        ctx,
      ).map((overwrite) => ({ ...overwrite, channelId: upserted.id }));
      if (overwrites.length > 0) {
        await prisma.permissionOverwrite.createMany({ data: overwrites });
      }
    }

    // 4. 멤버 수집 — GUILD_MEMBERS Privileged Intent 미승인(403)이면 기록 후 계속 진행
    let memberCount = 0;
    try {
      const members = await getGuildMembers(ctx.guildId);
      // MemberRole 연결용 역할 남부 id 맵 (방금 동기화한 역할 기준)
      const roleRows = await prisma.roleCurrent.findMany({
        where: { installationId: ctx.installationId, deletedAt: null },
        select: { id: true, discordId: true },
      });
      const roleIdByDiscordId = new Map(roleRows.map((row) => [row.discordId, row.id]));
      for (const member of members) {
        const mapped = mapMember(member, ctx);
        if (!mapped) continue; // user 없는 부분 페이로드 방어
        const upsertedMember = await prisma.memberCurrent.upsert({
          where: mapped.where,
          create: mapped.create,
          update: mapped.update,
        });
        // 멤버-역할은 전량 재구성 (역할 목록 diff보다 단순)
        await prisma.memberRole.deleteMany({ where: { memberId: upsertedMember.id } });
        const memberRoles = mapped.roleDiscordIds
          .map((roleDiscordId) => {
            const roleId = roleIdByDiscordId.get(roleDiscordId);
            if (!roleId) return null; // 동기화 경합으로 current에 없는 역할은 건너뜀
            return {
              memberId: upsertedMember.id,
              roleId,
              organizationId: ctx.organizationId,
              guildId: ctx.guildId,
              memberDiscordId: upsertedMember.discordId,
              roleDiscordId,
            };
          })
          .filter((row): row is NonNullable<typeof row> => row !== null);
        if (memberRoles.length > 0) {
          await prisma.memberRole.createMany({ data: memberRoles });
        }
        memberCount += 1;
      }
    } catch (error) {
      if (error instanceof DiscordApiError && error.status === 403) {
        // Privileged Intent 미승인 — 치명적이지 않으므로 기록하고 계속
        await recordFailure(ctx, 'members', 'intent_not_approved', error);
        log('멤버 수집 스킵 (GUILD_MEMBERS Intent 미승인)');
      } else {
        throw error;
      }
    }

    // 5. 감사 로그 수집 — 커서 이후 증분, 권한 없으면 기록 후 계속
    let auditCount = 0;
    try {
      const cursor = await prisma.collectorCursor.findUnique({
        where: {
          organizationId_guildId_collectorType: {
            organizationId: ctx.organizationId,
            guildId: ctx.guildId,
            collectorType: 'audit_log',
          },
        },
      });
      const auditLog = await getGuildAuditLogs(
        ctx.guildId,
        cursor?.lastEntityDiscordId ?? undefined,
      );
      for (const entry of auditLog.audit_log_entries) {
        await prisma.auditEntry.upsert(mapAuditEntry(entry, ctx));
        auditCount += 1;
      }
      // 응답은 최신순이므로 첫 항목이 새 커서
      const latestEntryId = auditLog.audit_log_entries[0]?.id;
      if (latestEntryId) {
        await prisma.collectorCursor.upsert({
          where: {
            organizationId_guildId_collectorType: {
              organizationId: ctx.organizationId,
              guildId: ctx.guildId,
              collectorType: 'audit_log',
            },
          },
          update: { lastEntityDiscordId: latestEntryId, cursor: latestEntryId },
          create: {
            organizationId: ctx.organizationId,
            guildId: ctx.guildId,
            collectorType: 'audit_log',
            lastEntityDiscordId: latestEntryId,
            cursor: latestEntryId,
          },
        });
      }
    } catch (error) {
      if (error instanceof DiscordApiError && error.status === 403) {
        // View Audit Log 권한 부족 — 치명적이지 않으므로 기록하고 계속
        await recordFailure(ctx, 'audit_log', 'missing_permission', error);
        log('감사 로그 수집 스킵 (View Audit Log 권한 부족)');
      } else {
        throw error;
      }
    }

    // 6. 이번 실행에 확인되지 않은 기존 레코드 소프트 삭제 (삭제 이벤트 누락 보정)
    const staleWhere = {
      installationId: ctx.installationId,
      deletedAt: null,
      OR: [{ lastSeenAt: { lt: seenAt } }, { lastSeenAt: null }],
    };
    const [staleRoles, staleChannels, staleMembers] = await prisma.$transaction([
      prisma.roleCurrent.updateMany({ where: staleWhere, data: { deletedAt: seenAt } }),
      prisma.channelCurrent.updateMany({ where: staleWhere, data: { deletedAt: seenAt } }),
      prisma.memberCurrent.updateMany({ where: staleWhere, data: { deletedAt: seenAt } }),
    ]);

    // 7. lastSyncAt 갱신
    await prisma.guildInstallation.update({
      where: { id: installation.id },
      data: { lastSyncAt: seenAt, botPresent: true, status: 'active' },
    });

    log('전체 동기화 완료', {
      event_type: 'collector.sync.completed',
      reason: data.reason,
      roles: roles.length,
      channels: channels.length,
      members: memberCount,
      audit_entries: auditCount,
      soft_deleted: {
        roles: staleRoles.count,
        channels: staleChannels.count,
        members: staleMembers.count,
      },
    });
    return { ok: true, guildId: ctx.guildId };
  } catch (error) {
    // 치명적 실패: 기록 후 rethrow해 BullMQ 재시도(attempts 3, exponential backoff)에 맡긴다
    const errorCode =
      error instanceof DiscordApiError
        ? error.status === 404
          ? 'bot_not_in_guild'
          : error.status === 403
            ? 'missing_permission'
            : 'api_error'
        : 'internal_error';
    await recordFailure(ctx, 'sync', errorCode, error);
    throw error;
  }
}

export const syncProcessor = createLoggedProcessor(QUEUE_NAMES.Sync, handleSync);

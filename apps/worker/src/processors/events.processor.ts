/**
 * events 프로세서: Gateway 이벤트 Envelope 정규화 잡.
 *
 * 잡 형식: 이름 = envelope.eventType (예: 'discord.role.created'), 데이터 { envelope }.
 *
 * 처리 절차:
 * 1. envelope를 EventEnvelope 테이블에 insert — eventId/deduplicationKey unique
 *    위반(P2002) 시 중복 수신으로 간주하고 스킵 (at-least-once 전달 대비 멱등)
 * 2. eventType별 분기로 current 테이블 반영 (source 'gateway')
 * 3. ChangeEvent 기록 (before/after, 원인 envelope 연결)
 *
 * payload에 필요한 필드가 없는 부분 페이로드는 current upsert를 스킵하고
 * ChangeEvent만 남긴다 (이벤트 유실 방지가 최우선).
 */
import {
  EVENT_NAMES,
  QUEUE_NAMES,
  type EventEnvelope,
  type EventsIngestJob,
} from '@nullops/contracts';
import { Prisma, prisma } from '@nullops/database';
import type { Job } from 'bullmq';
import type { RawChannel, RawMember, RawRole } from '../discord/types.js';
import { markUninstalled, resolveInstallation } from '../services/installation.service.js';
import { mapChannel, mapMember, mapRole } from '../services/sync-mapper.js';
import { createLoggedProcessor, type JobDataWithGuild } from './common.js';

/** EventEnvelope 보관 기간 (TTL 삭제 배치의 기준, 기획서 보관 정책 확정 전 임시값) */
const ENVELOPE_TTL_DAYS = 90;

type ChangeKind = 'created' | 'updated' | 'deleted';

/** 페이로드에서 엔터티를 꺼낸다. 필드가 없으면 undefined (부분 페이로드 허용) */
function payloadEntity<T>(payload: Record<string, unknown>, key: string): T | undefined {
  const value = payload[key];
  if (value && typeof value === 'object') return value as T;
  return undefined;
}

/** ChangeEvent 기록 (before/after와 원인 envelope 연결) */
async function recordChangeEvent(
  envelopeRowId: string,
  envelope: EventEnvelope,
  entityType: string,
  entityDiscordId: string,
  changeType: ChangeKind,
  before: unknown,
  after: unknown,
): Promise<void> {
  await prisma.changeEvent.create({
    data: {
      organizationId: envelope.organizationId,
      guildId: envelope.guildId,
      entityType,
      entityDiscordId,
      changeType,
      source: envelope.source,
      before: before === null || before === undefined ? Prisma.JsonNull : (before as Prisma.InputJsonValue),
      after: after === null || after === undefined ? Prisma.JsonNull : (after as Prisma.InputJsonValue),
      envelopeId: envelopeRowId,
      occurredAt: new Date(envelope.occurredAt),
    },
  });
}

async function handleEvents(job: Job<JobDataWithGuild>): Promise<unknown> {
  const { envelope } = job.data as unknown as EventsIngestJob;
  const occurredAt = new Date(envelope.occurredAt);
  const expiresAt = new Date(occurredAt.getTime() + ENVELOPE_TTL_DAYS * 24 * 60 * 60 * 1000);

  // 1. Envelope 영속화 — unique 위반은 중복 수신이므로 스킵 (멱등)
  let envelopeRowId: string;
  try {
    const row = await prisma.eventEnvelope.create({
      data: {
        eventId: envelope.eventId,
        eventType: envelope.eventType,
        schemaVersion: envelope.schemaVersion,
        organizationId: envelope.organizationId,
        guildId: envelope.guildId,
        source: envelope.source,
        occurredAt,
        receivedAt: new Date(envelope.receivedAt),
        sequence: BigInt(envelope.sequence),
        traceId: envelope.traceId,
        deduplicationKey: envelope.deduplicationKey,
        payload: envelope.payload as Prisma.InputJsonValue,
        expiresAt,
      },
    });
    envelopeRowId = row.id;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { ok: true, skipped: 'duplicate', eventId: envelope.eventId };
    }
    throw error;
  }

  // 이벤트 처리용 컨텍스트 — current 반영이 필요한 이벤트에서 설치를 해석한다
  const buildContext = async () => {
    const installation = await resolveInstallation(envelope.guildId, envelope.organizationId);
    return {
      installationId: installation.id,
      organizationId: installation.organizationId,
      guildId: envelope.guildId,
      source: 'gateway',
      seenAt: occurredAt,
    };
  };

  switch (envelope.eventType) {
    case EVENT_NAMES.DiscordGuildInstalled: {
      // 설치 레코드만 확보한다. lastSyncAt은 동기화(sync 잡)가 갱신하므로 건드리지 않음
      await resolveInstallation(envelope.guildId, envelope.organizationId);
      await recordChangeEvent(
        envelopeRowId, envelope, 'guild', envelope.guildId, 'created', null, envelope.payload,
      );
      break;
    }

    case EVENT_NAMES.DiscordGuildUninstalled: {
      await markUninstalled(envelope.guildId);
      await recordChangeEvent(
        envelopeRowId, envelope, 'guild', envelope.guildId, 'deleted', null, envelope.payload,
      );
      break;
    }

    case EVENT_NAMES.DiscordRoleCreated:
    case EVENT_NAMES.DiscordRoleUpdated: {
      const role = payloadEntity<RawRole>(envelope.payload, 'role');
      if (!role?.id) {
        // 부분 페이로드 — ChangeEvent만 남긴다
        await recordChangeEvent(envelopeRowId, envelope, 'role', 'unknown', 'updated', null, envelope.payload);
        break;
      }
      const ctx = await buildContext();
      const before = await prisma.roleCurrent.findUnique({
        where: {
          organizationId_guildId_discordId: {
            organizationId: ctx.organizationId,
            guildId: ctx.guildId,
            discordId: role.id,
          },
        },
      });
      await prisma.roleCurrent.upsert(mapRole(role, ctx));
      await recordChangeEvent(
        envelopeRowId, envelope, 'role', role.id,
        envelope.eventType === EVENT_NAMES.DiscordRoleCreated ? 'created' : 'updated',
        before, role,
      );
      break;
    }

    case EVENT_NAMES.DiscordRoleDeleted: {
      const role = payloadEntity<RawRole>(envelope.payload, 'role');
      const roleId = role?.id ?? (envelope.payload.roleId as string | undefined);
      if (!roleId) {
        await recordChangeEvent(envelopeRowId, envelope, 'role', 'unknown', 'deleted', null, envelope.payload);
        break;
      }
      const installation = await prisma.guildInstallation.findFirst({
        where: { guildId: envelope.guildId },
      });
      if (!installation) break; // 설치 정보가 없으면 current 반영 불가 — Envelope/ChangeEvent만 남김
      const before = await prisma.roleCurrent.updateMany({
        where: {
          installationId: installation.id,
          discordId: roleId,
          deletedAt: null,
        },
        data: { deletedAt: occurredAt },
      });
      await recordChangeEvent(envelopeRowId, envelope, 'role', roleId, 'deleted', before.count > 0 ? { discordId: roleId } : null, null);
      break;
    }

    case EVENT_NAMES.DiscordChannelCreated:
    case EVENT_NAMES.DiscordChannelUpdated: {
      const channel = payloadEntity<RawChannel>(envelope.payload, 'channel');
      if (!channel?.id) {
        await recordChangeEvent(envelopeRowId, envelope, 'channel', 'unknown', 'updated', null, envelope.payload);
        break;
      }
      const ctx = await buildContext();
      const before = await prisma.channelCurrent.findUnique({
        where: {
          organizationId_guildId_discordId: {
            organizationId: ctx.organizationId,
            guildId: ctx.guildId,
            discordId: channel.id,
          },
        },
      });
      await prisma.channelCurrent.upsert(mapChannel(channel, ctx));
      await recordChangeEvent(
        envelopeRowId, envelope, 'channel', channel.id,
        envelope.eventType === EVENT_NAMES.DiscordChannelCreated ? 'created' : 'updated',
        before, channel,
      );
      break;
    }

    case EVENT_NAMES.DiscordChannelDeleted: {
      const channel = payloadEntity<RawChannel>(envelope.payload, 'channel');
      const channelId = channel?.id ?? (envelope.payload.channelId as string | undefined);
      if (!channelId) {
        await recordChangeEvent(envelopeRowId, envelope, 'channel', 'unknown', 'deleted', null, envelope.payload);
        break;
      }
      const installation = await prisma.guildInstallation.findFirst({
        where: { guildId: envelope.guildId },
      });
      if (!installation) break;
      await prisma.channelCurrent.updateMany({
        where: { installationId: installation.id, discordId: channelId, deletedAt: null },
        data: { deletedAt: occurredAt },
      });
      await recordChangeEvent(envelopeRowId, envelope, 'channel', channelId, 'deleted', { discordId: channelId }, null);
      break;
    }

    case EVENT_NAMES.DiscordMemberJoined:
    case EVENT_NAMES.DiscordMemberUpdated: {
      const member = payloadEntity<RawMember>(envelope.payload, 'member');
      if (!member?.user?.id) {
        await recordChangeEvent(envelopeRowId, envelope, 'member', 'unknown', 'updated', null, envelope.payload);
        break;
      }
      const ctx = await buildContext();
      const before = await prisma.memberCurrent.findUnique({
        where: {
          organizationId_guildId_discordId: {
            organizationId: ctx.organizationId,
            guildId: ctx.guildId,
            discordId: member.user.id,
          },
        },
      });
      const mappedMember = mapMember(member, ctx)!;
      // roleDiscordIds는 MemberRole 재구성용 부가 필드이므로 upsert 인자에서는 제외
      const { roleDiscordIds: _roleDiscordIds, ...memberUpsert } = mappedMember;
      await prisma.memberCurrent.upsert(memberUpsert);
      await recordChangeEvent(
        envelopeRowId, envelope, 'member', member.user.id,
        envelope.eventType === EVENT_NAMES.DiscordMemberJoined ? 'created' : 'updated',
        before, member,
      );
      break;
    }

    case EVENT_NAMES.DiscordMemberLeft: {
      const member = payloadEntity<RawMember>(envelope.payload, 'member');
      const user = payloadEntity<{ id: string }>(envelope.payload, 'user');
      const userId = member?.user?.id ?? user?.id ?? (envelope.payload.userId as string | undefined);
      if (!userId) {
        await recordChangeEvent(envelopeRowId, envelope, 'member', 'unknown', 'deleted', null, envelope.payload);
        break;
      }
      const installation = await prisma.guildInstallation.findFirst({
        where: { guildId: envelope.guildId },
      });
      if (!installation) break;
      await prisma.memberCurrent.updateMany({
        where: { installationId: installation.id, discordId: userId, deletedAt: null },
        data: { deletedAt: occurredAt },
      });
      await recordChangeEvent(envelopeRowId, envelope, 'member', userId, 'deleted', { discordId: userId }, null);
      break;
    }

    default:
      // Phase 1에서 정규화하지 않는 이벤트는 Envelope 저장으로 충분하다
      break;
  }

  return { ok: true, eventId: envelope.eventId, eventType: envelope.eventType };
}

export const eventsProcessor = createLoggedProcessor(QUEUE_NAMES.Events, handleEvents);

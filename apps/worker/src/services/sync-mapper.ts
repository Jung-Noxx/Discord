/**
 * Discord REST 응답 → DB upsert 입력 변환기 (순수 함수 모음).
 *
 * Prisma/네트워크에 의존하지 않으므로 단위 테스트에서 그대로 사용한다.
 * current 테이블 공통 규칙: source, rawJson(원본 보존), lastSeenAt 갱신.
 * 모든 Snowflake는 문자열 고정 (NFR-002).
 */
// 타입 전용 import — 런타임 순수성(테스트에서 Prisma 미로딩)을 유지한다
import type { Prisma } from '@nullops/database';
import type {
  RawAuditLogEntry,
  RawChannel,
  RawGuild,
  RawMember,
  RawPermissionOverwrite,
  RawRole,
} from '../discord/types.js';

/** 변환 컨텍스트 — 테넌트/설치 식별자와 수집 출처, 이번 실행 시각 */
export interface MapContext {
  installationId: string;
  organizationId: string;
  guildId: string;
  /** 수집 출처: rest_sync, gateway 등 */
  source: string;
  /** 이번 동기화 실행 시각 (lastSeenAt에 기록) */
  seenAt: Date;
}

function uniqueWhere(ctx: MapContext, discordId: string) {
  return {
    organizationId_guildId_discordId: {
      organizationId: ctx.organizationId,
      guildId: ctx.guildId,
      discordId,
    },
  };
}

/** 길드 정보 → GuildCurrent upsert 입력 (길드는 discordId = guildId) */
export function mapGuild(raw: RawGuild, ctx: MapContext) {
  const data = {
    name: raw.name,
    icon: raw.icon,
    ownerDiscordId: raw.owner_id,
    features: raw.features,
    verificationLevel: raw.verification_level ?? null,
    locale: raw.preferred_locale ?? null,
    memberCount: raw.approximate_member_count ?? null,
    source: ctx.source,
    rawJson: raw as unknown as Prisma.InputJsonValue,
    lastSeenAt: ctx.seenAt,
  };
  return {
    where: uniqueWhere(ctx, raw.id),
    create: {
      installationId: ctx.installationId,
      organizationId: ctx.organizationId,
      guildId: ctx.guildId,
      discordId: raw.id,
      ...data,
    },
    update: { ...data, deletedAt: null },
  };
}

/** 역할 → RoleCurrent upsert 입력. permissions는 문자열 그대로 유지 (64비트 초과 가능) */
export function mapRole(raw: RawRole, ctx: MapContext) {
  const data = {
    name: raw.name,
    permissions: String(raw.permissions),
    position: raw.position,
    color: raw.color,
    managed: raw.managed,
    mentionable: raw.mentionable,
    source: ctx.source,
    rawJson: raw as unknown as Prisma.InputJsonValue,
    lastSeenAt: ctx.seenAt,
  };
  return {
    where: uniqueWhere(ctx, raw.id),
    create: {
      installationId: ctx.installationId,
      organizationId: ctx.organizationId,
      guildId: ctx.guildId,
      discordId: raw.id,
      ...data,
    },
    update: { ...data, deletedAt: null },
  };
}

/** 채널 → ChannelCurrent upsert 입력 */
export function mapChannel(raw: RawChannel, ctx: MapContext) {
  const data = {
    type: raw.type,
    parentDiscordId: raw.parent_id ?? null,
    // 스레드/DM 등 이름 없는 채널 타입 방어
    name: raw.name ?? '',
    position: raw.position,
    topic: raw.topic ?? null,
    flags: raw.flags ?? 0,
    source: ctx.source,
    rawJson: raw as unknown as Prisma.InputJsonValue,
    lastSeenAt: ctx.seenAt,
  };
  return {
    where: uniqueWhere(ctx, raw.id),
    create: {
      installationId: ctx.installationId,
      organizationId: ctx.organizationId,
      guildId: ctx.guildId,
      discordId: raw.id,
      ...data,
    },
    update: { ...data, deletedAt: null },
  };
}

/**
 * 채널의 권한 오버라이트 → PermissionOverwrite create 입력 목록.
 * Discord type: 0=role, 1=member → 스키마의 targetType 문자열로 변환.
 */
export function mapPermissionOverwrites(
  channelDiscordId: string,
  overwrites: RawPermissionOverwrite[] | undefined,
  ctx: MapContext,
) {
  return (overwrites ?? []).map((overwrite) => ({
    organizationId: ctx.organizationId,
    guildId: ctx.guildId,
    channelDiscordId,
    targetDiscordId: overwrite.id,
    targetType: overwrite.type === 1 ? 'member' : 'role',
    // 허용/거부 비트필드는 문자열 고정 (NFR-002)
    allow: String(overwrite.allow),
    deny: String(overwrite.deny),
  }));
}

/**
 * 멤버 → MemberCurrent upsert 입력.
 * user 객체가 없는 부분 페이로드는 null을 반환해 호출 측에서 스킵한다.
 */
export function mapMember(raw: RawMember, ctx: MapContext) {
  if (!raw.user?.id) return null;
  const data = {
    userDiscordId: raw.user.id, // discordId와 동일 값 (스키마 주석 참조)
    nickname: raw.nick ?? null,
    joinedAt: raw.joined_at ? new Date(raw.joined_at) : null,
    timeoutUntil: raw.communication_disabled_until
      ? new Date(raw.communication_disabled_until)
      : null,
    flags: raw.flags ?? 0,
    source: ctx.source,
    rawJson: raw as unknown as Prisma.InputJsonValue,
    lastSeenAt: ctx.seenAt,
  };
  return {
    where: uniqueWhere(ctx, raw.user.id),
    create: {
      installationId: ctx.installationId,
      organizationId: ctx.organizationId,
      guildId: ctx.guildId,
      discordId: raw.user.id,
      ...data,
    },
    update: { ...data, deletedAt: null },
    /** MemberRole 재구성용 역할 Snowflake 목록 */
    roleDiscordIds: raw.roles ?? [],
  };
}

/** Discord 에포크(2015-01-01 UTC) — Snowflake 타임스탬프 추출용 */
const DISCORD_EPOCH_MS = 1420070400000n;

/**
 * Snowflake에서 발생 시각을 추출한다.
 * 주의: ID를 number로 변환·저장하는 것이 아니라, 정밀도 손실 방지를 위해
 * BigInt 산술로 타임스탬프 비트만 꺼내는 용도다 (NFR-002 준수).
 */
export function snowflakeToDate(snowflake: string): Date {
  return new Date(Number((BigInt(snowflake) >> 22n) + DISCORD_EPOCH_MS));
}

/** 감사 로그 항목 → AuditEntry upsert 입력 */
export function mapAuditEntry(
  raw: RawAuditLogEntry,
  ctx: Pick<MapContext, 'organizationId' | 'guildId'>,
) {
  const data = {
    actionType: raw.action_type,
    userDiscordId: raw.user_id ?? null,
    targetDiscordId: raw.target_id ?? null,
    // exactOptionalPropertyTypes 대응: 값이 없으면 키 자체를 생략한다 (DB NULL)
    ...(raw.changes ? { changes: raw.changes as unknown as Prisma.InputJsonValue } : {}),
    reason: raw.reason ?? null,
    ...(raw.options ? { options: raw.options as Prisma.InputJsonValue } : {}),
    occurredAt: snowflakeToDate(raw.id),
  };
  return {
    where: {
      organizationId_guildId_discordId: {
        organizationId: ctx.organizationId,
        guildId: ctx.guildId,
        discordId: raw.id,
      },
    },
    create: {
      organizationId: ctx.organizationId,
      guildId: ctx.guildId,
      discordId: raw.id,
      ...data,
    },
    update: data,
  };
}

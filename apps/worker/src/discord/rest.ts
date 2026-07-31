/**
 * Discord REST 클라이언트 래퍼.
 *
 * Gateway 로그인 없이 REST만 사용한다 (수신/처리 분리 — Gateway는 discord-agent의 역할).
 * 토큰은 DISCORD_BOT_TOKEN 환경변수에서 읽는다 (필수).
 *
 * Rate limit: 429/5xx 응답은 discord.js REST가 Retry-After 헤더를 읽어
 * 자동으로 대기·재시도하므로 여기서 별도 재시도 로직을 두지 않는다.
 * 권한 부족(403) 등 재시도가 무의미한 오류는 DiscordApiError로 구분해 던진다.
 */
import { DiscordAPIError, REST, Routes } from 'discord.js';
import { requireEnv } from '../env.js';
import type {
  RawAuditLog,
  RawChannel,
  RawGuild,
  RawMember,
  RawRole,
} from './types.js';

/** Discord API 오류. status(HTTP)와 code(Discord 오류 코드)로 원인을 구분한다. */
export class DiscordApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: number,
    message: string,
  ) {
    super(message);
    this.name = 'DiscordApiError';
  }
}

/** 멤버 목록 1페이지 최대 크기 (Discord API 상한) */
const MEMBER_PAGE_LIMIT = 1000;
/** 감사 로그 수집 시 1회 요청 크기 */
const AUDIT_LOG_LIMIT = 100;

let restClient: REST | null = null;

/** REST 싱글턴. 최초 호출 시 DISCORD_BOT_TOKEN을 검증한다. */
function getRest(): REST {
  if (!restClient) {
    restClient = new REST({ version: '10' }).setToken(requireEnv('DISCORD_BOT_TOKEN'));
  }
  return restClient;
}

/** discord.js 오류를 DiscordApiError로 변환해 던진다. 그 외 오류는 그대로 전파. */
function wrapError(error: unknown): never {
  if (error instanceof DiscordAPIError) {
    throw new DiscordApiError(error.status, Number(error.code), error.message);
  }
  throw error;
}

/** 길드 정보 조회 (with_counts로 대략적 멤버 수 포함). 봇 미설치 시 404, 접근 불가 시 403. */
export async function getGuild(guildId: string): Promise<RawGuild> {
  try {
    return (await getRest().get(Routes.guild(guildId), {
      query: new URLSearchParams({ with_counts: 'true' }),
    })) as RawGuild;
  } catch (error) {
    wrapError(error);
  }
}

/** 길드 역할 전체 조회 */
export async function getGuildRoles(guildId: string): Promise<RawRole[]> {
  try {
    return (await getRest().get(Routes.guildRoles(guildId))) as RawRole[];
  } catch (error) {
    wrapError(error);
  }
}

/** 길드 채널 전체 조회 (권한 오버라이트 포함) */
export async function getGuildChannels(guildId: string): Promise<RawChannel[]> {
  try {
    return (await getRest().get(Routes.guildChannels(guildId))) as RawChannel[];
  } catch (error) {
    wrapError(error);
  }
}

/** 단일 멤버 조회 */
export async function getGuildMember(guildId: string, userId: string): Promise<RawMember> {
  try {
    return (await getRest().get(Routes.guildMember(guildId, userId))) as RawMember;
  } catch (error) {
    wrapError(error);
  }
}

/**
 * 길드 멤버 전체 조회.
 * `after`(마지막 사용자 Snowflake) 기준으로 1000명 단위 페이지네이션한다.
 * GUILD_MEMBERS Privileged Intent가 승인되지 않았으면 403이 발생한다 —
 * 호출 측에서 DiscordApiError(403)를 잡아 'intent_not_approved'로 처리한다.
 */
export async function getGuildMembers(guildId: string): Promise<RawMember[]> {
  const members: RawMember[] = [];
  let after: string | undefined;
  for (;;) {
    const query = new URLSearchParams({ limit: String(MEMBER_PAGE_LIMIT) });
    if (after) query.set('after', after);
    let page: RawMember[];
    try {
      page = (await getRest().get(Routes.guildMembers(guildId), { query })) as RawMember[];
    } catch (error) {
      wrapError(error);
    }
    members.push(...page);
    if (page.length < MEMBER_PAGE_LIMIT) break;
    const last = page[page.length - 1];
    if (!last?.user?.id) break;
    after = last.user.id;
  }
  return members;
}

/**
 * 감사 로그 조회.
 * `afterEntryId`를 주면 해당 항목 이후(더 최신)의 항목만 가져온다 (증분 수집 커서).
 * View Audit Log 권한이 없으면 403이 발생한다.
 */
export async function getGuildAuditLogs(
  guildId: string,
  afterEntryId?: string,
): Promise<RawAuditLog> {
  const query = new URLSearchParams({ limit: String(AUDIT_LOG_LIMIT) });
  if (afterEntryId) query.set('after', afterEntryId);
  try {
    return (await getRest().get(Routes.guildAuditLog(guildId), { query })) as RawAuditLog;
  } catch (error) {
    wrapError(error);
  }
}

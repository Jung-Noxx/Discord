/**
 * Discord REST API 응답의 최소 원시 타입.
 *
 * discord.js REST는 응답을 `unknown`으로 반환하므로, 워커가 실제로 사용하는
 * 필드만 여기에 선언해 캐스팅한다. 런타임 의존이 없는 순수 타입 모듈이므로
 * 단위 테스트에서도 그대로 import할 수 있다.
 *
 * 주의: 모든 Snowflake 필드는 문자열 고정 (NFR-002 — number 변환 금지).
 */

/** GET /guilds/{id} (with_counts=true) */
export interface RawGuild {
  id: string;
  name: string;
  icon: string | null;
  owner_id: string;
  features: string[];
  verification_level?: number;
  preferred_locale?: string;
  approximate_member_count?: number;
}

/** GET /guilds/{id}/roles */
export interface RawRole {
  id: string;
  name: string;
  /** 권한 비트필드 — Discord가 문자열로 반환한다 (64비트 초과 가능, 문자열 유지) */
  permissions: string;
  position: number;
  color: number;
  managed: boolean;
  mentionable: boolean;
}

/** 채널 권한 오버라이트. type: 0=role, 1=member */
export interface RawPermissionOverwrite {
  id: string;
  type: number;
  allow: string;
  deny: string;
}

/** GET /guilds/{id}/channels */
export interface RawChannel {
  id: string;
  type: number;
  parent_id?: string | null;
  name?: string | null;
  position: number;
  topic?: string | null;
  flags?: number;
  permission_overwrites?: RawPermissionOverwrite[];
}

/** GET /guilds/{id}/members 응답의 user 객체 */
export interface RawUser {
  id: string;
  username: string;
  discriminator?: string;
  avatar?: string | null;
  bot?: boolean;
}

/** GET /guilds/{id}/members */
export interface RawMember {
  user?: RawUser;
  nick?: string | null;
  roles: string[];
  joined_at?: string | null;
  communication_disabled_until?: string | null;
  flags?: number;
}

/** GET /guilds/{id}/audit-logs 응답의 개별 항목 */
export interface RawAuditLogEntry {
  id: string;
  action_type: number;
  user_id?: string | null;
  target_id?: string | null;
  changes?: unknown[];
  reason?: string;
  options?: Record<string, unknown>;
}

/** GET /guilds/{id}/audit-logs */
export interface RawAuditLog {
  audit_log_entries: RawAuditLogEntry[];
}

/**
 * NullOps 남부 Event Envelope 타입.
 *
 * 직렬화(JSON) 시에는 snake_case 키를 사용한다:
 *   eventId          -> event_id
 *   eventType        -> event_type
 *   schemaVersion    -> schema_version
 *   organizationId   -> organization_id
 *   guildId          -> guild_id
 *   source           -> source
 *   occurredAt       -> occurred_at
 *   receivedAt       -> received_at
 *   sequence         -> sequence
 *   traceId          -> trace_id
 *   deduplicationKey -> deduplication_key
 *   payload          -> payload
 */

/** 이벤트 수집 출처. 새 출처 추가 시 이 유니온에만 반영한다. */
export type EventSource = 'gateway' | 'rest_sync' | 'audit_log' | 'nullops_action';

export interface EventEnvelope<TPayload = Record<string, unknown>> {
  /** ULID. 직렬화 키: event_id */
  eventId: string;
  /** 이벤트 이름 (예: "discord.role.updated"). EVENT_NAMES 참조. 직렬화 키: event_type */
  eventType: string;
  /** Envelope 스키마 버전. 현재 1. 직렬화 키: schema_version */
  schemaVersion: 1;
  /** 조직 UUID. 직렬화 키: organization_id */
  organizationId: string;
  /** Discord 길드 Snowflake (문자열, number 변환 금지). 직렬화 키: guild_id */
  guildId: string;
  /** 수집 출처. 직렬화 키: source */
  source: EventSource;
  /** 이벤트 발생 시각 (UTC ISO 8601 문자열). 직렬화 키: occurred_at */
  occurredAt: string;
  /** NullOps 수신 시각 (UTC ISO 8601 문자열). 직렬화 키: received_at */
  receivedAt: string;
  /** 길드 단위 순번. 직렬화 키: sequence */
  sequence: number;
  /** 분산 추적용 UUID. 직렬화 키: trace_id */
  traceId: string;
  /** 중복 제거 키 (동일 키 재수신 시 무시). 직렬화 키: deduplication_key */
  deduplicationKey: string;
  /** 이벤트 본문. 직렬화 키: payload */
  payload: TPayload;
}

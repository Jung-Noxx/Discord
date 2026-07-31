/**
 * Gateway 이벤트 → EventEnvelope 변환 유틸.
 */
import { ulid } from "ulid";
import type { EventEnvelope } from "@nullops/contracts";

export interface BuildEnvelopeInput {
  eventType: string;
  guildId: string;
  payload: Record<string, unknown>;
  /** Discord 측 이벤트 발생 시각. 없으면 현재 시각 사용 */
  occurredAt?: Date;
  /** 조직 UUID. 알고 있으면 전달, 모르면 생략 — envelope에는 빈 문자열로 들어가며 워커가 guildId로 해석한다 */
  organizationId?: string;
}

/**
 * 이벤트 envelope를 생성한다.
 *
 * - eventId: ULID로 생성 (시간 정렬 가능, 충돌 방지)
 * - deduplicationKey: `${guildId}:${eventType}:${eventId}` — Phase 1 수준의 단순 키.
 *   eventId가 매번 새 ULID이므로 사실상 재전송 중복 제거용이 아닌 식별용 키다.
 * - sequence: 길드별 단조 증가 시퀀스 — Redis/DB 기반 발급기 도입 전까지 0 고정.
 * - traceId: 트레이싱 파이프라인 도입 전까지 빈 문자열.
 */
export function buildEnvelope(input: BuildEnvelopeInput): EventEnvelope {
  const now = new Date();
  const occurredAt = input.occurredAt ?? now;
  const eventId = ulid();
  return {
    eventId,
    eventType: input.eventType,
    schemaVersion: 1,
    organizationId: input.organizationId ?? "",
    guildId: input.guildId,
    // Gateway 실시간 수신 이벤트이므로 출처는 'gateway' (EventSource 유니온 참조)
    source: "gateway",
    occurredAt: occurredAt.toISOString(),
    receivedAt: now.toISOString(),
    // TODO: 길드별 sequence 발급기 도입
    sequence: 0,
    // TODO: 트레이스 ID 발급 도입
    traceId: "",
    deduplicationKey: `${input.guildId}:${input.eventType}:${eventId}`,
    payload: input.payload,
  };
}

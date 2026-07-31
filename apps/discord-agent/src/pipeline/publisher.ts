/**
 * 이벤트 발행 인터페이스.
 *
 * Phase 0: ConsoleEventPublisher — envelope를 JSON 로그로 출력하는 기본 구현.
 * Phase 1: Redis Streams / BullMQ 기반 EventPublisher 구현으로 교체 예정.
 *          (큐 토폴로지: worker-default / worker-restore 분리 구조 반영)
 */
import type { EventEnvelope } from "@nullops/contracts";

export interface EventPublisher {
  publish(envelope: EventEnvelope): Promise<void>;
  close(): Promise<void>;
}

export class ConsoleEventPublisher implements EventPublisher {
  async publish(envelope: EventEnvelope): Promise<void> {
    // 구조화 로그 — 필드 규칙: service, event_type, guild_id, event_id
    console.log(
      JSON.stringify({
        service: "discord-agent",
        level: "info",
        msg: "이벤트 발행",
        event_type: envelope.eventType,
        event_id: envelope.eventId,
        guild_id: envelope.guildId,
        envelope,
      }),
    );
  }

  async close(): Promise<void> {
    // Phase 0 구현은 정리할 리소스 없음
  }
}

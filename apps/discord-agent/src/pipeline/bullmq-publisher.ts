/**
 * BullMQ 기반 이벤트 발행기.
 *
 * Gateway 이벤트 Envelope를 events 큐(QUEUE_NAMES.Events)에
 * EventsIngestJob 형태로 적재한다. 처리는 worker가 담당한다 (수신/처리 분리).
 *
 * ResilientPublisher: Redis 장애 시 프로세스가 죽지 않도록
 * 발행 실패를 로깅하고 콘솔 publisher로 폐백하는 래퍼.
 * (이 경우 이벤트는 큐에 적재되지 않으므로 유실 가능성이 있음 — 경고 로그 필수)
 */
import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { QUEUE_NAMES, type EventsIngestJob } from '@nullops/contracts';
import type { EventEnvelope } from '@nullops/contracts';
import { optionalEnv } from '../env.js';
import type { EventPublisher } from './publisher.js';
import { ConsoleEventPublisher } from './publisher.js';

/** BullMQ events 큐의 기본 잡 옵션 */
const EVENTS_JOB_OPTIONS = {
  attempts: 3,
  backoff: { type: 'exponential' as const, delay: 1000 },
  removeOnComplete: 1000,
  // 실패 잡은 DLQ 도입 전까지 보존해 수동 확인 가능하게 한다
  removeOnFail: 5000,
};

/** Redis 연결을 생성한다. BullMQ 요구사항에 따라 maxRetriesPerRequest는 null이어야 한다. */
export function createRedisConnection(): Redis {
  const url = optionalEnv('REDIS_URL', 'redis://localhost:6379');
  return new Redis(url, { maxRetriesPerRequest: null });
}

export class BullMqEventPublisher implements EventPublisher {
  private readonly queue: Queue<EventsIngestJob>;
  private readonly redis: Redis;

  constructor(redis?: Redis) {
    this.redis = redis ?? createRedisConnection();
    this.queue = new Queue<EventsIngestJob>(QUEUE_NAMES.Events, {
      connection: this.redis,
    });
  }

  async publish(envelope: EventEnvelope): Promise<void> {
    // 잡 이름은 envelope.eventType — worker가 잡 이름으로 라우팅한다
    await this.queue.add(envelope.eventType, { envelope }, EVENTS_JOB_OPTIONS);
  }

  async close(): Promise<void> {
    await this.queue.close();
    this.redis.disconnect();
  }
}

/**
 * 발행 실패 시 콘솔로 폐백하는 래퍼.
 * Redis 접속 실패 등으로 프로세스가 죽는 것을 막는다.
 * 단, 폐백된 이벤트는 큐에 적재되지 않으므로 유실된다 — 경고 로그로 노출한다.
 */
export class ResilientPublisher implements EventPublisher {
  private readonly primary: EventPublisher;
  private readonly fallback: EventPublisher;

  constructor(primary: EventPublisher, fallback: EventPublisher = new ConsoleEventPublisher()) {
    this.primary = primary;
    this.fallback = fallback;
  }

  async publish(envelope: EventEnvelope): Promise<void> {
    try {
      await this.primary.publish(envelope);
    } catch (error) {
      console.warn(
        JSON.stringify({
          service: 'discord-agent',
          level: 'warn',
          msg: '이벤트 큐 적재 실패 — 콘솔 폐백으로 전환합니다. 이 이벤트는 유실될 수 있습니다',
          event_type: envelope.eventType,
          event_id: envelope.eventId,
          guild_id: envelope.guildId,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
      await this.fallback.publish(envelope);
    }
  }

  async close(): Promise<void> {
    await this.primary.close();
    await this.fallback.close();
  }
}

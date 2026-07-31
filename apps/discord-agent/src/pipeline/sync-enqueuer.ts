/**
 * 동기화 요청 잡 적재기.
 *
 * sync 큐(QUEUE_NAMES.Sync)에 SyncRequestJob을 적재한다.
 * 실제 동기화(채널/역할/멤버 전체 수집)는 worker가 수행한다 (수신/처리 분리).
 *
 * 주의: guildCreate는 신규 설치와 봇 재시작 후 캐시 로드를 구분하지 않고
 * 모두 'install' 잡을 적재한다. 중복 적재되더라도 worker가 멱등하게 처리한다.
 */
import { Queue } from 'bullmq';
import type { Redis } from 'ioredis';
import { EVENT_NAMES, QUEUE_NAMES, type SyncRequestJob } from '@nullops/contracts';
import { createRedisConnection } from './bullmq-publisher.js';

export interface SyncJobEnqueuer {
  enqueue(job: SyncRequestJob): Promise<void>;
  close(): Promise<void>;
}

/** BullMQ sync 큐의 기본 잡 옵션 */
const SYNC_JOB_OPTIONS = {
  attempts: 3,
  backoff: { type: 'exponential' as const, delay: 1000 },
  removeOnComplete: 1000,
  // 실패 잡은 DLQ 도입 전까지 보존해 수동 확인 가능하게 한다
  removeOnFail: 5000,
};

export class BullMqSyncJobEnqueuer implements SyncJobEnqueuer {
  private readonly queue: Queue<SyncRequestJob>;
  private readonly redis: Redis;

  constructor(redis?: Redis) {
    this.redis = redis ?? createRedisConnection();
    this.queue = new Queue<SyncRequestJob>(QUEUE_NAMES.Sync, {
      connection: this.redis,
    });
  }

  async enqueue(job: SyncRequestJob): Promise<void> {
    // 잡 이름은 collector.sync.requested — worker가 잡 이름으로 라우팅한다
    await this.queue.add(EVENT_NAMES.CollectorSyncRequested, job, SYNC_JOB_OPTIONS);
  }

  async close(): Promise<void> {
    await this.queue.close();
    this.redis.disconnect();
  }
}

/**
 * 적재 실패 시 프로세스가 죽지 않도록 로깅만 하는 래퍼.
 * 동기화 잡은 유실돼도 치명적이지 않지만, 경고 로그로 노출한다.
 */
export class ResilientSyncJobEnqueuer implements SyncJobEnqueuer {
  private readonly primary: SyncJobEnqueuer;

  constructor(primary: SyncJobEnqueuer) {
    this.primary = primary;
  }

  async enqueue(job: SyncRequestJob): Promise<void> {
    try {
      await this.primary.enqueue(job);
    } catch (error) {
      console.warn(
        JSON.stringify({
          service: 'discord-agent',
          level: 'warn',
          msg: '동기화 잡 적재 실패 — 동기화가 실행되지 않을 수 있습니다',
          guild_id: job.guildId,
          reason: job.reason,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  }

  async close(): Promise<void> {
    await this.primary.close();
  }
}

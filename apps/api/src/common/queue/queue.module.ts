import { Global, Inject, Logger, Module, OnModuleDestroy } from '@nestjs/common';
import { Queue } from 'bullmq';
import type { RedisOptions } from 'ioredis';
import { QUEUE_NAMES } from '@nullops/contracts';
import { SYNC_QUEUE } from './queue.constants';

/**
 * REDIS_URL을 ioredis 연결 옵션으로 변환한다.
 *
 * 연결은 lazy로 이루어진다(lazyConnect) — Redis가 없어도 API 프로세스는 부팅되고,
 * 큐를 실제로 사용하는 첫 명령에서 연결을 시도한다. 연결 실패 시 재연결을 무한
 * 재시도하지 않고 즉시 실패시켜(retryStrategy: null) 호출부에서 503으로 변환한다.
 * maxRetriesPerRequest: null은 BullMQ의 필수 요구사항이다.
 */
function buildRedisOptions(redisUrl: string): RedisOptions {
  const url = new URL(redisUrl);
  return {
    host: url.hostname,
    port: Number(url.port) || 6379,
    username: url.username || undefined,
    password: url.password || undefined,
    db: url.pathname.length > 1 ? Number(url.pathname.slice(1)) || 0 : 0,
    tls: url.protocol === 'rediss:' ? {} : undefined,
    maxRetriesPerRequest: null,
    lazyConnect: true,
    enableOfflineQueue: true,
    retryStrategy: () => null,
  };
}

/**
 * BullMQ 큐 모듈 (전역).
 * Phase 1에서는 Sync 큐만 제공한다. REDIS_URL이 설정되지 않은 환경에서는
 * 프로바이더가 null을 반환하며, 큐 의존 엔드포인트는 이 경우 503을 응답한다.
 */
@Global()
@Module({
  providers: [
    {
      provide: SYNC_QUEUE,
      useFactory: (): Queue | null => {
        const redisUrl = process.env.REDIS_URL;
        if (!redisUrl) {
          new Logger('QueueModule').warn(
            'REDIS_URL이 설정되지 않아 Sync 큐를 비활성화한다. 큐 의존 엔드포인트는 503을 반환한다.',
          );
          return null;
        }
        return new Queue(QUEUE_NAMES.Sync, { connection: buildRedisOptions(redisUrl) });
      },
    },
  ],
  exports: [SYNC_QUEUE],
})
export class QueueModule implements OnModuleDestroy {
  constructor(@Inject(SYNC_QUEUE) private readonly syncQueue: Queue | null) {}

  onModuleDestroy(): void {
    // lazyConnect라 연결된 적 없을 수 있으므로 close() 대신 즉시 disconnect()한다
    try {
      this.syncQueue?.disconnect();
    } catch {
      // 종료 중 연결 정리 실패는 무시한다
    }
  }
}

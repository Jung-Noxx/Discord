import { Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import type { CollectorStatus, SyncRequestJob } from '@nullops/contracts';
import { PrismaService } from '../../common/prisma/prisma.service';
import { SYNC_QUEUE } from '../../common/queue/queue.constants';
import { computeCollectorFeatures } from './collector.features';

/**
 * sync 큐의 최소 구조 타입 — BullMQ Queue와 구조적으로 호환된다.
 * 서비스가 bullmq 패키지에 직접 의존하지 않도록 분리한다 (큐 구현은 QueueModule이 담당).
 */
export interface SyncQueue {
  add(
    name: string,
    data: SyncRequestJob,
    opts?: { deduplication?: { id: string } },
  ): Promise<unknown>;
}

/**
 * 수집기(Collector) 서비스.
 * 책임: 길드별 수집 상태 조회, 수동 재동기화 요청 접수(sync 큐 적재).
 */
@Injectable()
export class CollectorService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(SYNC_QUEUE) private readonly syncQueue: SyncQueue | null,
  ) {}

  /** 길드의 수집 상태 요약을 계산한다 */
  async getCollectorStatus(guildId: string): Promise<CollectorStatus> {
    const installation = await this.requireInstallation(guildId);

    const [roleCount, channelCount, memberCount, auditEntryCount, failures] = await Promise.all([
      this.prisma.client.roleCurrent.count({ where: { guildId, deletedAt: null } }),
      this.prisma.client.channelCurrent.count({ where: { guildId, deletedAt: null } }),
      this.prisma.client.memberCurrent.count({ where: { guildId, deletedAt: null } }),
      this.prisma.client.auditEntry.count({ where: { guildId } }),
      this.prisma.client.collectionFailure.findMany({
        where: { guildId, resolvedAt: null },
        orderBy: { occurredAt: 'desc' },
        select: { collectorType: true, errorCode: true },
      }),
    ]);

    return {
      guildId,
      installationStatus: installation.status as CollectorStatus['installationStatus'],
      botPresent: installation.botPresent,
      lastSyncAt: installation.lastSyncAt?.toISOString() ?? null,
      features: computeCollectorFeatures({
        roleCount,
        channelCount,
        memberCount,
        auditEntryCount,
        failures,
      }),
    };
  }

  /**
   * 수동 재동기화 요청 — SyncRequestJob을 sync 큐에 적재한다 (워커가 소비).
   * 큐가 비활성(REDIS_URL 미설정)이거나 적재에 실패하면 503 QUEUE_UNAVAILABLE.
   */
  async requestSync(guildId: string): Promise<{ queued: true }> {
    const installation = await this.requireInstallation(guildId);

    if (!this.syncQueue) {
      throw new ServiceUnavailableException({
        code: 'QUEUE_UNAVAILABLE',
        message: '동기화 큐가 설정되지 않았습니다. 관리자에게 문의하세요.',
      });
    }

    const job: SyncRequestJob = {
      guildId,
      organizationId: installation.organizationId,
      reason: 'manual',
    };

    try {
      // deduplication: 이미 대기 중인 동일 길드 수동 동기화가 있으면 중복 적재하지 않는다
      await this.syncQueue.add('sync-request', job, {
        deduplication: { id: `sync:manual:${guildId}` },
      });
    } catch {
      throw new ServiceUnavailableException({
        code: 'QUEUE_UNAVAILABLE',
        message: '동기화 큐에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.',
      });
    }

    return { queued: true };
  }

  /** 설치 레코드 조회 — 없으면 404 GUILD_NOT_FOUND */
  private async requireInstallation(guildId: string) {
    const installation = await this.prisma.client.guildInstallation.findFirst({
      where: { guildId, deletedAt: null },
    });
    if (!installation) {
      throw new NotFoundException({
        code: 'GUILD_NOT_FOUND',
        message: '해당 Discord 서버가 NullOps에 설치되어 있지 않습니다.',
      });
    }
    return installation;
  }
}

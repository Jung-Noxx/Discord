import { HttpException, HttpStatus } from '@nestjs/common';
import { CollectorService, SyncQueue } from './collector.service';
import { computeCollectorFeatures } from './collector.features';
import type { PrismaService } from '../../common/prisma/prisma.service';

const GUILD_ID = '123456789012345678';

const installation = {
  id: 'inst-1',
  organizationId: 'org-1',
  guildId: GUILD_ID,
  status: 'active',
  botPresent: true,
  lastSyncAt: new Date('2026-07-30T12:00:00.000Z'),
};

/** PrismaService 목 — collector-status 계산에 필요한 delegate만 흉낸다 */
function createPrismaMock(overrides?: {
  installation?: unknown;
  counts?: Partial<{
    roles: number;
    channels: number;
    members: number;
    auditEntries: number;
  }>;
  failures?: Array<{ collectorType: string; errorCode: string | null }>;
}) {
  const counts = overrides?.counts ?? {};
  return {
    client: {
      guildInstallation: {
        findFirst: jest
          .fn()
          .mockResolvedValue(
            overrides && 'installation' in overrides ? overrides.installation : installation,
          ),
      },
      roleCurrent: { count: jest.fn().mockResolvedValue(counts.roles ?? 0) },
      channelCurrent: { count: jest.fn().mockResolvedValue(counts.channels ?? 0) },
      memberCurrent: { count: jest.fn().mockResolvedValue(counts.members ?? 0) },
      auditEntry: { count: jest.fn().mockResolvedValue(counts.auditEntries ?? 0) },
      collectionFailure: {
        findMany: jest.fn().mockResolvedValue(overrides?.failures ?? []),
      },
    },
  } as unknown as PrismaService;
}

describe('computeCollectorFeatures (순수 계산 로직)', () => {
  it('데이터가 있고 실패 기록이 없으면 모든 기능이 available이다', () => {
    const features = computeCollectorFeatures({
      roleCount: 5,
      channelCount: 10,
      memberCount: 100,
      auditEntryCount: 3,
      failures: [],
    });

    expect(features).toEqual([
      { feature: 'roles', status: 'available' },
      { feature: 'channels', status: 'available' },
      { feature: 'members', status: 'available' },
      { feature: 'audit_log', status: 'available' },
    ]);
  });

  it('members에 intent_not_approved 실패가 있으면 해당 상태와 remedy를 반환한다', () => {
    const features = computeCollectorFeatures({
      roleCount: 0,
      channelCount: 0,
      memberCount: 0,
      auditEntryCount: 0,
      failures: [{ collectorType: 'members', errorCode: 'intent_not_approved' }],
    });

    const members = features.find((f) => f.feature === 'members');
    expect(members?.status).toBe('intent_not_approved');
    expect(members?.remedy).toContain('Server Members Intent');
    // 다른 기능에는 영향이 없다
    expect(features.find((f) => f.feature === 'roles')?.status).toBe('available');
  });

  it('audit_log에 missing_permission 실패가 있으면 데이터가 있어도 실패 상태가 우선한다', () => {
    const features = computeCollectorFeatures({
      roleCount: 0,
      channelCount: 0,
      memberCount: 0,
      auditEntryCount: 7,
      failures: [{ collectorType: 'audit_log', errorCode: 'missing_permission' }],
    });

    const auditLog = features.find((f) => f.feature === 'audit_log');
    expect(auditLog?.status).toBe('missing_permission');
    expect(auditLog?.remedy).toContain('감사 로그 보기');
  });

  it('알 수 없는 errorCode는 available로 처리한다', () => {
    const features = computeCollectorFeatures({
      roleCount: 0,
      channelCount: 0,
      memberCount: 0,
      auditEntryCount: 0,
      failures: [{ collectorType: 'roles', errorCode: 'unknown_error' }],
    });

    expect(features.find((f) => f.feature === 'roles')?.status).toBe('available');
  });
});

describe('CollectorService.getCollectorStatus', () => {
  const queue: SyncQueue = { add: jest.fn() };

  it('설치 레코드가 없으면 404 GUILD_NOT_FOUND를 던진다', async () => {
    const service = new CollectorService(createPrismaMock({ installation: null }), queue);

    const error = (await service
      .getCollectorStatus(GUILD_ID)
      .catch((e: unknown) => e)) as HttpException;
    expect(error).toBeInstanceOf(HttpException);
    expect(error.getStatus()).toBe(HttpStatus.NOT_FOUND);
    expect(error.getResponse()).toMatchObject({ code: 'GUILD_NOT_FOUND' });
  });

  it('contracts의 CollectorStatus 형태로 응답한다', async () => {
    const service = new CollectorService(
      createPrismaMock({
        counts: { roles: 3, channels: 8, members: 42, auditEntries: 1 },
      }),
      queue,
    );

    const status = await service.getCollectorStatus(GUILD_ID);

    expect(status).toEqual({
      guildId: GUILD_ID,
      installationStatus: 'active',
      botPresent: true,
      lastSyncAt: '2026-07-30T12:00:00.000Z',
      features: [
        { feature: 'roles', status: 'available' },
        { feature: 'channels', status: 'available' },
        { feature: 'members', status: 'available' },
        { feature: 'audit_log', status: 'available' },
      ],
    });
  });

  it('미해결 실패 기록을 기능 상태에 반영한다', async () => {
    const prisma = createPrismaMock({
      failures: [{ collectorType: 'members', errorCode: 'intent_not_approved' }],
    });
    const service = new CollectorService(prisma, queue);

    const status = await service.getCollectorStatus(GUILD_ID);

    const members = status.features.find((f) => f.feature === 'members');
    expect(members?.status).toBe('intent_not_approved');
    expect(members?.remedy).toBeDefined();
    // 미해결(resolvedAt: null) 실패만 조회하는지 확인
    expect(
      (prisma as never as { client: { collectionFailure: { findMany: jest.Mock } } }).client
        .collectionFailure.findMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({ where: { guildId: GUILD_ID, resolvedAt: null } }),
    );
  });
});

describe('CollectorService.requestSync', () => {
  it('SyncRequestJob을 sync 큐에 적재하고 queued: true를 반환한다', async () => {
    const add = jest.fn().mockResolvedValue({ id: 'job-1' });
    const service = new CollectorService(createPrismaMock(), { add });

    const result = await service.requestSync(GUILD_ID);

    expect(result).toEqual({ queued: true });
    expect(add).toHaveBeenCalledWith(
      'sync-request',
      { guildId: GUILD_ID, organizationId: 'org-1', reason: 'manual' },
      { deduplication: { id: `sync:manual:${GUILD_ID}` } },
    );
  });

  it('설치 레코드가 없으면 404 GUILD_NOT_FOUND를 던진다', async () => {
    const add = jest.fn();
    const service = new CollectorService(createPrismaMock({ installation: null }), { add });

    const error = (await service.requestSync(GUILD_ID).catch((e: unknown) => e)) as HttpException;
    expect(error.getStatus()).toBe(HttpStatus.NOT_FOUND);
    expect(error.getResponse()).toMatchObject({ code: 'GUILD_NOT_FOUND' });
    expect(add).not.toHaveBeenCalled();
  });

  it('큐가 비활성(null)이면 503 QUEUE_UNAVAILABLE을 던진다', async () => {
    const service = new CollectorService(createPrismaMock(), null);

    const error = (await service.requestSync(GUILD_ID).catch((e: unknown) => e)) as HttpException;
    expect(error.getStatus()).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    expect(error.getResponse()).toMatchObject({ code: 'QUEUE_UNAVAILABLE' });
  });

  it('큐 적재가 실패하면 503 QUEUE_UNAVAILABLE을 던진다', async () => {
    const add = jest.fn().mockRejectedValue(new Error('connect ECONNREFUSED'));
    const service = new CollectorService(createPrismaMock(), { add });

    const error = (await service.requestSync(GUILD_ID).catch((e: unknown) => e)) as HttpException;
    expect(error.getStatus()).toBe(HttpStatus.SERVICE_UNAVAILABLE);
    expect(error.getResponse()).toMatchObject({ code: 'QUEUE_UNAVAILABLE' });
  });
});

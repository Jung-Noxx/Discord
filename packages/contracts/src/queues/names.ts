/**
 * NullOps 남부 큐 이름 상수.
 * 큐 이름은 문자열 리터럴을 직접 쓰지 말고 이 상수를 사용한다.
 *
 * 기획서 §11: 수신(Gateway)과 처리(Worker)를 분리하고,
 * 모든 Discord 이벤트는 Event Envelope로 감싸 큐를 통과한다.
 */
export const QUEUE_NAMES = {
  /** Gateway 이벤트 Envelope 수집 큐 (discord-agent → worker 정규화) */
  Events: 'events',
  /** 전체/부분 동기화 작업 */
  Sync: 'sync',
  /** Audit Log 수집·상관관계 작업 */
  Audit: 'audit',
  /** 위험 규칙 평가 작업 */
  Risk: 'risk',
  /** 스냅샷 생성 작업 */
  Snapshot: 'snapshot',
  /** 복구 작업 (전용 worker-restore로 분리 가능) */
  Restore: 'restore',
  /** 데이터 내보내기 작업 */
  Export: 'export',
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

/** worker-default가 처리하는 큐 */
export const DEFAULT_WORKER_QUEUES: readonly QueueName[] = [
  QUEUE_NAMES.Events,
  QUEUE_NAMES.Sync,
  QUEUE_NAMES.Audit,
  QUEUE_NAMES.Risk,
  QUEUE_NAMES.Snapshot,
  QUEUE_NAMES.Export,
];

/** worker-restore가 처리하는 큐 (복구는 독립 워커로 격리) */
export const RESTORE_WORKER_QUEUES: readonly QueueName[] = [QUEUE_NAMES.Restore];

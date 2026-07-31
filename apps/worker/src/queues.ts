/**
 * 큐 이름 상수.
 *
 * 단일 소스는 @nullops/contracts의 QUEUE_NAMES다 (하드코딩 금지).
 * 이 파일은 발행자(discord-agent, api)와 소비자(worker)가 같은 큐 이름을
 * 공유하도록 contracts를 re-export하는 얇은 래퍼다.
 *
 * 기획서상 워커 토폴로지:
 * - worker-default: events / sync / audit / risk / snapshot / export 잡 처리
 * - worker-restore: restore 잡 전용 (복원 작업은 장시간·고자원 작업이므로
 *   별도 워커로 분리해 기본 큐 처리를 막지 않는다)
 */
export {
  QUEUE_NAMES,
  DEFAULT_WORKER_QUEUES,
  RESTORE_WORKER_QUEUES,
  type QueueName,
} from '@nullops/contracts';

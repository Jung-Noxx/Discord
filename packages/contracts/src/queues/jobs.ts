/**
 * 큐에 적재되는 잡(Job) 페이로드 타입.
 * 발행자(discord-agent, api)와 소비자(worker)가 이 타입을 공유한다.
 */
import type { EventEnvelope } from '../events/envelope.js';

/** events 큐 — Gateway 이벤트 Envelope 수집 잡 */
export interface EventsIngestJob {
  envelope: EventEnvelope;
}

/** sync 큐 — 동기화 요청 잡 */
export interface SyncRequestJob {
  /** 대상 길드 Snowflake (문자열) */
  guildId: string;
  /** 조직 UUID (모를 경우 생략 — 워커가 guildId로 해석) */
  organizationId?: string;
  /** 요청 사유: 설치 직후 최초 동기화 / 수동 재동기화 / 정기 정합성 점검 */
  reason: 'install' | 'manual' | 'reconcile';
  /** 수동 요청 시 요청자 (NullOps 사용자 UUID 또는 Discord 사용자 Snowflake) */
  requestedBy?: string;
}

/** audit 큐 — Audit Log 수집 잡 */
export interface AuditPollJob {
  guildId: string;
  organizationId?: string;
  /** 이후 항목만 수집 (커서). 없으면 최근 페이지부터 */
  afterEntryId?: string;
}

/** risk 큐 — 위험 규칙 평가 잡 */
export interface RiskEvaluateJob {
  guildId: string;
  organizationId?: string;
  /** 평가 트리거: 동기화 완료 / 상태 변경 / 수동 */
  trigger: 'sync_completed' | 'state_changed' | 'manual';
}

/** snapshot 큐 — 스냅샷 생성 잡 */
export interface SnapshotCreateJob {
  guildId: string;
  organizationId?: string;
  createdBy?: string;
  source: 'auto_sync' | 'manual' | 'scheduled' | 'pre_restore';
}

/** restore 큐 — 복구 실행 잡 */
export interface RestoreExecuteJob {
  restoreJobId: string;
  guildId: string;
  organizationId?: string;
}

/** export 큐 — 데이터 내보내기 잡 */
export interface ExportJob {
  guildId: string;
  organizationId?: string;
  requestedBy: string;
  format: 'json';
}

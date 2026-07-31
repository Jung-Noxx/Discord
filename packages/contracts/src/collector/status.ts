/**
 * 수집기(Collector) 상태 관련 공유 타입.
 * 기획서 §5: 기능별 가용 상태를 "수집 완료/권한 부족/Intent 미승인/API 미지원/수집 비활성"으로 구분해 표시한다.
 */

/** 기능별 수집 가용 상태 */
export type CollectorFeatureStatus =
  | 'available' // 수집 완료
  | 'missing_permission' // 봇 권한 부족
  | 'intent_not_approved' // Privileged Intent 미승인/비활성
  | 'api_unsupported' // Discord API 미지원
  | 'disabled'; // 고객이 수집 비활성화

/** 기능 단위 상태 항목 */
export interface CollectorFeatureState {
  /** 기능 키 (예: "roles", "channels", "members", "audit_log", "message_content") */
  feature: string;
  status: CollectorFeatureStatus;
  /** 사용자에게 보여줄 해결 절차 (권한 부족 등 상태일 때) */
  remedy?: string;
}

/** 동기화 진행 상태 */
export type SyncRunStatus = 'queued' | 'running' | 'completed' | 'failed';

/** 길드 수집 상태 요약 (API 응답용) */
export interface CollectorStatus {
  guildId: string;
  installationStatus: 'active' | 'suspended' | 'uninstalled';
  botPresent: boolean;
  lastSyncAt: string | null;
  features: CollectorFeatureState[];
}

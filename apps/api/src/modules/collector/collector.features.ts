import type { CollectorFeatureState, CollectorFeatureStatus } from '@nullops/contracts';

/** 기능별 상태 계산에 필요한 입력 데이터 */
export interface CollectorFeatureInput {
  roleCount: number;
  channelCount: number;
  memberCount: number;
  auditEntryCount: number;
  /** 미해결(resolved_at IS NULL) 수집 실패 기록 — 최신순 정렬되어 있어야 한다 */
  failures: Array<{ collectorType: string; errorCode: string | null }>;
}

/** 상태별 사용자 안내(해결 절차) — 한국어 */
const REMEDIES: Record<Exclude<CollectorFeatureStatus, 'available'>, string> = {
  missing_permission:
    'Discord 서버 설정 > 역할에서 NullOps 봇 역할에 필요한 권한(예: 감사 로그 보기)을 부여한 뒤, 재동기화를 실행하세요.',
  intent_not_approved:
    'Discord 개발자 포털 > Bot > Privileged Gateway Intents에서 Server Members Intent를 활성화한 뒤, 재동기화를 실행하세요. (Intent 승인이 필요한 경우 Discord의 승인을 기다려야 합니다.)',
  api_unsupported:
    'Discord API가 이 데이터를 제공하지 않습니다. NullOps 업데이트를 통해 지원 여부가 변경될 수 있습니다.',
  disabled: '수집 설정에서 해당 기능의 수집을 다시 활성화하세요.',
};

/** CollectionFailure.errorCode 문자열을 CollectorFeatureStatus로 해석한다 */
function toFeatureStatus(
  errorCode: string | null,
): Exclude<CollectorFeatureStatus, 'available'> | null {
  if (
    errorCode === 'missing_permission' ||
    errorCode === 'intent_not_approved' ||
    errorCode === 'api_unsupported' ||
    errorCode === 'disabled'
  ) {
    return errorCode;
  }
  return null;
}

/**
 * 길드의 기능별 수집 가용 상태를 계산한다 (기획서 §5).
 * - roles/channels: RoleCurrent/ChannelCurrent 데이터 존재 시 available
 * - members: MemberCurrent 존재 여부 + CollectionFailure의 intent_not_approved 기록 확인
 * - audit_log: AuditEntry 존재 또는 실패 기록 확인
 * 모든 기능에서 미해결 실패 기록이 있으면 데이터 존재 여부보다 우선하여
 * 해당 상태와 remedy(한국어 해결 절차)를 반환한다.
 * (데이터가 아직 없고 실패 기록도 없으면 = 최초 동기화 전 — available로 표시한다)
 */
export function computeCollectorFeatures(input: CollectorFeatureInput): CollectorFeatureState[] {
  const features: Array<[string, number]> = [
    ['roles', input.roleCount],
    ['channels', input.channelCount],
    ['members', input.memberCount],
    ['audit_log', input.auditEntryCount],
  ];

  return features.map(([feature, count]) => {
    const latestFailure = input.failures.find((f) => f.collectorType === feature);
    const failureStatus = latestFailure ? toFeatureStatus(latestFailure.errorCode) : null;
    if (failureStatus) {
      return { feature, status: failureStatus, remedy: REMEDIES[failureStatus] };
    }
    void count; // 데이터 존재 여부는 향후 'pending' 등 상태 추가 시 활용
    return { feature, status: 'available' as const };
  });
}

/**
 * risk 프로세서: 권한 리스크 분석 잡.
 *
 * TODO(Phase 1 구현 지점):
 * - 위험 권한 조합(예: Administrator 부여 역할) 탐지
 * - 리스크 스코어 계산 및 알림 이벤트 발행
 */
import { createLoggedProcessor } from "./common.js";
import { QUEUE_NAMES } from "../queues.js";

export const riskProcessor = createLoggedProcessor(QUEUE_NAMES.RISK);

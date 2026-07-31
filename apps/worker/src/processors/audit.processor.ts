/**
 * audit 프로세서: 감사 로그 수집·적재 잡.
 *
 * TODO(Phase 1 구현 지점):
 * - 감사 이벤트 envelope를 영구 저장소(audit 테이블)에 적재
 * - 감사 로그 조회 API용 인덱싱
 */
import { createLoggedProcessor } from "./common.js";
import { QUEUE_NAMES } from "../queues.js";

export const auditProcessor = createLoggedProcessor(QUEUE_NAMES.Audit);

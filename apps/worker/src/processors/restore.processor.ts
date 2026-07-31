/**
 * restore 프로세서: 스냅샷 복원 잡.
 *
 * 복원 작업은 장시간·고자원 작업이므로 worker-restore 전용 워커로
 * 분리해 실행할 수 있어야 한다 (기획서: worker-default / worker-restore 분리).
 * 별도 진입점 예시: src/restore-index.ts에서 이 프로세서만 Worker로 등록.
 *
 * TODO(Phase 1 구현 지점):
 * - 스냅샷 아티팩트 로드 및 diff 계산
 * - Discord REST로 역할/채널/설정 복원 실행 (레이트리밋 고려)
 */
import { createLoggedProcessor } from "./common.js";
import { QUEUE_NAMES } from "../queues.js";

export const restoreProcessor = createLoggedProcessor(QUEUE_NAMES.RESTORE);

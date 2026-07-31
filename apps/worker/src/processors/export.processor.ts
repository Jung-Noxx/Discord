/**
 * export 프로세서: 데이터 익스포트 잡.
 *
 * TODO(Phase 1 구현 지점):
 * - 길드 데이터 CSV/JSON 익스포트 생성
 * - 완료 후 다운로드 링크 발급 및 만료 처리
 */
import { createLoggedProcessor } from "./common.js";
import { QUEUE_NAMES } from "../queues.js";

export const exportProcessor = createLoggedProcessor(QUEUE_NAMES.EXPORT);

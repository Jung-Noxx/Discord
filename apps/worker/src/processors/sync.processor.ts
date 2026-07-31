/**
 * sync 프로세서: 최초 전체 동기화 잡.
 *
 * TODO(Phase 1 구현 지점):
 * - Discord REST로 길드 구조(역할/채널/멤버) 전체 스냅샷 수집
 * - @nullops/database를 통해 DB에 upsert
 * - 진행률을 잡 progress로 보고 (job.updateProgress)
 */
import { createLoggedProcessor } from "./common.js";
import { QUEUE_NAMES } from "../queues.js";

export const syncProcessor = createLoggedProcessor(QUEUE_NAMES.SYNC);

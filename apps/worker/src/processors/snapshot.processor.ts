/**
 * snapshot 프로세서: 백업 스냅샷 생성 잡.
 *
 * TODO(Phase 1 구현 지점):
 * - 길드 설정/역할/채널 구조 스냅샷 생성
 * - 스냅샷 아티팩트를 오브젝트 스토리지에 업로드
 */
import { createLoggedProcessor } from "./common.js";
import { QUEUE_NAMES } from "../queues.js";

export const snapshotProcessor = createLoggedProcessor(QUEUE_NAMES.Snapshot);

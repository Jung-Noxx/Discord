/**
 * 워커 프로세서 일괄 export.
 */
import type { Processor } from 'bullmq';
import type { JobDataWithGuild } from './common.js';
import { QUEUE_NAMES, type QueueName } from '../queues.js';
import { eventsProcessor } from './events.processor.js';
import { syncProcessor } from './sync.processor.js';
import { auditProcessor } from './audit.processor.js';
import { riskProcessor } from './risk.processor.js';
import { snapshotProcessor } from './snapshot.processor.js';
import { restoreProcessor } from './restore.processor.js';
import { exportProcessor } from './export.processor.js';

export const PROCESSORS: Record<QueueName, Processor<JobDataWithGuild>> = {
  [QUEUE_NAMES.Events]: eventsProcessor,
  [QUEUE_NAMES.Sync]: syncProcessor,
  [QUEUE_NAMES.Audit]: auditProcessor,
  [QUEUE_NAMES.Risk]: riskProcessor,
  [QUEUE_NAMES.Snapshot]: snapshotProcessor,
  [QUEUE_NAMES.Restore]: restoreProcessor,
  [QUEUE_NAMES.Export]: exportProcessor,
};

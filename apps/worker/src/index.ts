/**
 * NullOps BullMQ 워커 진입점.
 *
 * - Redis 연결: REDIS_URL 환경변수 (기본 redis://localhost:6379)
 * - 큐별 Worker 등록 후 잡을 소비한다.
 * - WORKER_ROLE로 처리 큐를 선택한다:
 *   - default: events/sync/audit/risk/snapshot/export (worker-default)
 *   - restore: restore 전용 (worker-restore — 복원은 장시간·고자원 작업이므로 분리)
 *   - all: 전체 (로컬 개발용, Phase 0 기본값)
 */
import { Worker, type JobsOptions, type WorkerOptions } from "bullmq";
import { Redis } from "ioredis";
import { DEFAULT_WORKER_QUEUES, RESTORE_WORKER_QUEUES, type QueueName } from "./queues.js";
import { PROCESSORS } from "./processors/index.js";
import { optionalEnv } from "./env.js";

/**
 * 공통 잡 옵션 — 재시도 정책.
 * attempts 3회, exponential backoff (기본 지연 1초 → 2초 → 4초).
 * 잡 적재 지점에서 queue.add(name, data, DEFAULT_JOB_OPTIONS)로 사용한다.
 */
export const DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: { type: "exponential", delay: 1000 },
};

function resolveQueues(role: string): readonly QueueName[] {
  switch (role) {
    case "default":
      return DEFAULT_WORKER_QUEUES;
    case "restore":
      return RESTORE_WORKER_QUEUES;
    case "all":
      return [...DEFAULT_WORKER_QUEUES, ...RESTORE_WORKER_QUEUES];
    default:
      console.error(`[환경변수 오류] 알 수 없는 WORKER_ROLE 값입니다: ${role} (default|restore|all 중 하나여야 합니다)`);
      process.exit(1);
  }
}

async function main(): Promise<void> {
  const redisUrl = optionalEnv("REDIS_URL", "redis://localhost:6379");
  const role = optionalEnv("WORKER_ROLE", "all");
  const queues = resolveQueues(role);

  const connection = new Redis(redisUrl, {
    // BullMQ 요구사항: blocking 명령 사용을 위해 null이어야 함
    maxRetriesPerRequest: null,
  });

  // 재시도/DLQ 정책:
  // - attempts/backoff는 BullMQ 특성상 Worker 옵션이 아니라 잡 적재 시의 JobOptions로
  //   지정되므로, 아래 DEFAULT_JOB_OPTIONS 상수로 정의해 적재 지점(Phase 1의
  //   discord-agent Redis publisher 등)에서 공통 사용한다.
  // - 모든 재시도 소진 시 잡은 failed 상태로 남는다.
  //   TODO(Phase 1): failed 잡을 DLQ 큐로 이동시키는 전용 리스너 추가
  const workerOptions: WorkerOptions = {
    connection,
    // 큐당 동시 처리 잡 수 (I/O 바운드 작업 위주이므로 5로 시작)
    concurrency: 5,
  };

  const workers = queues.map(
    (queueName) => new Worker(queueName, PROCESSORS[queueName], workerOptions),
  );

  for (const worker of workers) {
    worker.on("failed", (job, error) => {
      console.error(
        JSON.stringify({
          service: "worker",
          level: "error",
          msg: "잡 실패",
          queue: worker.name,
          job_id: job?.id ?? null,
          guild_id: job?.data?.guildId ?? null,
          attempts_made: job?.attemptsMade ?? null,
          error: error.message,
        }),
      );
    });
  }

  console.log(
    JSON.stringify({
      service: "worker",
      level: "info",
      msg: "워커가 시작되었습니다",
      worker_role: role,
      queues,
      redis_url: redisUrl,
    }),
  );

  // Graceful shutdown: SIGINT/SIGTERM 수신 시 워커와 Redis 연결을 순서대로 정리
  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(
      JSON.stringify({
        service: "worker",
        level: "info",
        msg: "종료 신호 수신 — 셧다운을 시작합니다",
        signal,
      }),
    );
    try {
      await Promise.all(workers.map((w) => w.close()));
      connection.disconnect();
    } finally {
      process.exit(0);
    }
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

main().catch((error) => {
  console.error(
    JSON.stringify({
      service: "worker",
      level: "fatal",
      msg: "워커 시작 실패",
      error: error instanceof Error ? error.message : String(error),
    }),
  );
  process.exit(1);
});

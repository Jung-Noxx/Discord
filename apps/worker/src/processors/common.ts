/**
 * 프로세서 공통 유틸.
 * Phase 0: 잡 수신 → 구조화 로그 → 핸들러 실행 → 완료 로그를 출력하는 최소 뼈대.
 *
 * 로그 필드 규칙: service, queue, job_id, job_name, guild_id(있는 경우)
 */
import type { Job, Processor } from "bullmq";

export interface JobDataWithGuild {
  guildId?: string;
  [key: string]: unknown;
}

export type JobHandler = (job: Job<JobDataWithGuild>) => Promise<unknown>;

/** Phase 0 기본 핸들러: 아무 처리 없이 완료를 반환한다. */
const noopHandler: JobHandler = async () => ({ ok: true });

export function createLoggedProcessor(
  queueName: string,
  handler: JobHandler = noopHandler,
): Processor<JobDataWithGuild> {
  return async (job: Job<JobDataWithGuild>) => {
    console.log(
      JSON.stringify({
        service: "worker",
        level: "info",
        msg: "잡 수신",
        queue: queueName,
        job_id: job.id,
        job_name: job.name,
        guild_id: job.data.guildId ?? null,
        attempt: job.attemptsMade + 1,
      }),
    );

    const result = await handler(job);

    console.log(
      JSON.stringify({
        service: "worker",
        level: "info",
        msg: "잡 완료",
        queue: queueName,
        job_id: job.id,
        job_name: job.name,
        guild_id: job.data.guildId ?? null,
      }),
    );
    return result;
  };
}

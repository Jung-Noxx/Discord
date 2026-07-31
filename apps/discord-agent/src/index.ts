/**
 * NullOps Discord 에이전트 진입점.
 * discord.js v14 Gateway 클라이언트를 띄워 이벤트를 수집하고
 * EventEnvelope로 변환해 publisher로 전달한다.
 *
 * Rate limit 참고:
 * - discord.js는 REST 요청에 대해 내장 레이트리밋 큐를 사용하며, 이를 신뢰한다.
 * - 429 응답 수신 시 재시도(backoff 포함)는 discord.js에 위임한다.
 *   (Global 429는 discord.js가 전역 정지 후 자동 재개)
 */
import { Client, Events, GatewayIntentBits } from "discord.js";
import { requireEnv } from "./env.js";
import { BullMqEventPublisher, ResilientPublisher } from "./pipeline/bullmq-publisher.js";
import { BullMqSyncJobEnqueuer, ResilientSyncJobEnqueuer } from "./pipeline/sync-enqueuer.js";
import { registerEventHandlers } from "./events/index.js";
import { registerInteractionHandler } from "./commands/handler.js";

async function main(): Promise<void> {
  const token = requireEnv("DISCORD_BOT_TOKEN");

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      // Privileged Intent: Discord 개발자 포털에서 활성화 필요 (100+ 서버 시 인증 필요)
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildModeration,
      GatewayIntentBits.GuildMessages,
      // 주의: MessageContent(Privileged) Intent는 절대 켜지 않는다.
      // NullOps 정책상 메시지 본문 수집은 기본 OFF이며, 구조 메타데이터만 수집한다.
    ],
  });

  // Phase 1: BullMQ publisher. Redis 장애 시 프로세스가 죽지 않도록
  // Resilient 래퍼가 발행 실패를 로깅하고 콘솔로 폐백한다.
  const publisher = new ResilientPublisher(new BullMqEventPublisher());
  const syncEnqueuer = new ResilientSyncJobEnqueuer(new BullMqSyncJobEnqueuer());

  client.once(Events.ClientReady, (readyClient) => {
    console.log(
      JSON.stringify({
        service: "discord-agent",
        level: "info",
        msg: "Discord 에이전트가 준비되었습니다",
        bot_user: readyClient.user.tag,
        guild_count: readyClient.guilds.cache.size,
      }),
    );
  });

  const on = client.on.bind(client) as (event: string, listener: (...args: unknown[]) => void) => void;
  registerEventHandlers(client, publisher, syncEnqueuer);
  registerInteractionHandler(on, syncEnqueuer);

  // Graceful shutdown: SIGINT/SIGTERM 수신 시 Gateway 연결 정리 후 종료
  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(
      JSON.stringify({
        service: "discord-agent",
        level: "info",
        msg: "종료 신호 수신 — 셧다운을 시작합니다",
        signal,
      }),
    );
    try {
      client.destroy();
      // 큐/Redis 연결 정리
      await publisher.close();
      await syncEnqueuer.close();
    } finally {
      process.exit(0);
    }
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));

  await client.login(token);
}

main().catch((error) => {
  console.error(
    JSON.stringify({
      service: "discord-agent",
      level: "fatal",
      msg: "에이전트 시작 실패",
      error: error instanceof Error ? error.message : String(error),
    }),
  );
  process.exit(1);
});

/**
 * 길드 설치/제거 이벤트 핸들러: guildCreate / guildDelete.
 *
 * guildCreate: 봇이 새 길드에 설치되었을 때(또는 재시작 후 길드 캐시 로드 시) 발생한다.
 * 설치 이벤트 envelope 발행 + 최초 동기화 잡(sync 큐) 적재.
 *
 * 주의: guildCreate는 신규 설치와 캐시 로드를 구분하지 않는다.
 * 중복 적재되더라도 worker가 멱등하게 처리하므로 여기서는 판별하지 않는다.
 */
import { Events, type Guild } from "discord.js";
import { EVENT_NAMES } from "@nullops/contracts";
import { buildEnvelope } from "../pipeline/envelope.js";
import type { EventPublisher } from "../pipeline/publisher.js";
import type { SyncJobEnqueuer } from "../pipeline/sync-enqueuer.js";

export function registerGuildHandlers(
  on: (event: string, listener: (...args: any[]) => unknown) => void,
  publisher: EventPublisher,
  syncEnqueuer: SyncJobEnqueuer,
): void {
  on(Events.GuildCreate, async (guild: Guild) => {
    const envelope = buildEnvelope({
      eventType: EVENT_NAMES.DiscordGuildInstalled,
      guildId: guild.id,
      payload: {
        guildId: guild.id,
        name: guild.name,
        ownerId: guild.ownerId,
        memberCount: guild.memberCount,
        joinedAt: guild.joinedAt?.toISOString() ?? null,
      },
    });
    await publisher.publish(envelope);

    // 설치 직후 최초 동기화 요청 — 실제 수집은 worker가 수행
    await syncEnqueuer.enqueue({ guildId: guild.id, reason: "install" });
  });

  on(Events.GuildDelete, async (guild: Guild) => {
    const envelope = buildEnvelope({
      eventType: EVENT_NAMES.DiscordGuildUninstalled,
      guildId: guild.id,
      payload: {
        guildId: guild.id,
        // unavailable(장애로 인한 일시 미가용) 길드는 name이 없을 수 있다
        name: guild.available ? guild.name : null,
      },
    });
    await publisher.publish(envelope);
  });
}

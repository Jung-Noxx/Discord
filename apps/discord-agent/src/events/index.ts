/**
 * 이벤트 핸들러 일괄 등록.
 */
import type { Client } from "discord.js";
import type { EventPublisher } from "../pipeline/publisher.js";
import type { SyncJobEnqueuer } from "../pipeline/sync-enqueuer.js";
import { registerGuildHandlers } from "./guild.js";
import { registerRoleHandlers } from "./roles.js";
import { registerChannelHandlers } from "./channels.js";
import { registerMemberHandlers } from "./members.js";

export function registerEventHandlers(
  client: Client,
  publisher: EventPublisher,
  syncEnqueuer: SyncJobEnqueuer,
): void {
  // Client.on을 (event, listener) 형태로 바인딩해 각 등록 함수에 전달
  const on = client.on.bind(client) as (event: string, listener: (...args: any[]) => unknown) => void;
  registerGuildHandlers(on, publisher, syncEnqueuer);
  registerRoleHandlers(on, publisher);
  registerChannelHandlers(on, publisher);
  registerMemberHandlers(on, publisher);
}

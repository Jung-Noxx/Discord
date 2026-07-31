/**
 * 역할(role) 이벤트 핸들러: roleCreate / roleUpdate / roleDelete.
 * 권한 추적·감사의 핵심 수집 지점.
 */
import { Events, type Role } from "discord.js";
import { buildEnvelope } from "../pipeline/envelope.js";
import type { EventPublisher } from "../pipeline/publisher.js";
import { EVENT_NAMES } from "@nullops/contracts";

function serializeRole(role: Role): Record<string, unknown> {
  return {
    roleId: role.id,
    name: role.name,
    color: role.color,
    hoist: role.hoist,
    position: role.position,
    // 권한 비트필드 — 문자열로 직렬화 (bigint 직렬화 이슈 방지)
    permissions: role.permissions.bitfield.toString(),
    managed: role.managed,
    mentionable: role.mentionable,
  };
}

export function registerRoleHandlers(
  on: (event: string, listener: (...args: any[]) => unknown) => void,
  publisher: EventPublisher,
): void {
  on(Events.GuildRoleCreate, async (role: Role) => {
    await publisher.publish(
      buildEnvelope({
        eventType: EVENT_NAMES.DiscordRoleCreated,
        guildId: role.guild.id,
        payload: { role: serializeRole(role) },
      }),
    );
  });

  on(Events.GuildRoleUpdate, async (oldRole: Role, newRole: Role) => {
    await publisher.publish(
      buildEnvelope({
        eventType: EVENT_NAMES.DiscordRoleUpdated,
        guildId: newRole.guild.id,
        payload: {
          before: serializeRole(oldRole),
          after: serializeRole(newRole),
        },
      }),
    );
  });

  on(Events.GuildRoleDelete, async (role: Role) => {
    await publisher.publish(
      buildEnvelope({
        eventType: EVENT_NAMES.DiscordRoleDeleted,
        guildId: role.guild.id,
        payload: { role: serializeRole(role) },
      }),
    );
  });
}

/**
 * 멤버 이벤트 핸들러: guildMemberAdd / guildMemberUpdate / guildMemberRemove.
 *
 * 주의: GuildMembers는 Privileged Intent다 — Discord 개발자 포털에서
 * 활성화 및 (100+ 서버 시) 인증이 필요하다.
 */
import { Events, type GuildMember, type PartialGuildMember } from "discord.js";
import { buildEnvelope } from "../pipeline/envelope.js";
import type { EventPublisher } from "../pipeline/publisher.js";
import { EVENT_NAMES } from "@nullops/contracts";

type MemberLike = GuildMember | PartialGuildMember;

function serializeMember(member: MemberLike): Record<string, unknown> {
  return {
    userId: member.id,
    username: member.user?.username ?? null,
    nickname: member.nickname ?? null,
    roles: member.roles?.cache ? [...member.roles.cache.keys()] : [],
    joinedAt: member.joinedAt?.toISOString() ?? null,
    bot: member.user?.bot ?? false,
  };
}

export function registerMemberHandlers(
  on: (event: string, listener: (...args: any[]) => unknown) => void,
  publisher: EventPublisher,
): void {
  on(Events.GuildMemberAdd, async (member: GuildMember) => {
    await publisher.publish(
      buildEnvelope({
        eventType: EVENT_NAMES.DiscordMemberJoined,
        guildId: member.guild.id,
        payload: { member: serializeMember(member) },
      }),
    );
  });

  on(Events.GuildMemberUpdate, async (oldMember: MemberLike, newMember: GuildMember) => {
    await publisher.publish(
      buildEnvelope({
        eventType: EVENT_NAMES.DiscordMemberUpdated,
        guildId: newMember.guild.id,
        payload: {
          before: serializeMember(oldMember),
          after: serializeMember(newMember),
        },
      }),
    );
  });

  on(Events.GuildMemberRemove, async (member: MemberLike) => {
    await publisher.publish(
      buildEnvelope({
        eventType: EVENT_NAMES.DiscordMemberLeft,
        guildId: member.guild.id,
        payload: { member: serializeMember(member) },
      }),
    );
  });
}

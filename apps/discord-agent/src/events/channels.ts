/**
 * 채널 이벤트 핸들러: channelCreate / channelUpdate / channelDelete.
 * 길드(DM 아님) 채널만 수집한다.
 */
import {
  Events,
  ChannelType,
  type DMChannel,
  type NonThreadGuildBasedChannel,
} from "discord.js";
import { buildEnvelope } from "../pipeline/envelope.js";
import type { EventPublisher } from "../pipeline/publisher.js";
import { EVENT_NAMES } from "@nullops/contracts";

type ChannelLike = DMChannel | NonThreadGuildBasedChannel;

// DM 채널은 수집 대상이 아니다 (D-005). isDMBased()로 걸러낸 뒤에는 길드 채널로 좁혀진다.
function isGuildChannel(channel: ChannelLike): channel is NonThreadGuildBasedChannel {
  return channel.type !== ChannelType.DM && !channel.isDMBased();
}

function serializeChannel(channel: NonThreadGuildBasedChannel): Record<string, unknown> {
  return {
    channelId: channel.id,
    name: channel.name,
    type: channel.type,
    parentId: channel.parentId,
    position: channel.position,
  };
}

export function registerChannelHandlers(
  on: (event: string, listener: (...args: any[]) => unknown) => void,
  publisher: EventPublisher,
): void {
  on(Events.ChannelCreate, async (channel: ChannelLike) => {
    if (!isGuildChannel(channel)) return; // DM 채널은 수집 대상 아님
    await publisher.publish(
      buildEnvelope({
        eventType: EVENT_NAMES.DiscordChannelCreated,
        guildId: channel.guild.id,
        payload: { channel: serializeChannel(channel) },
      }),
    );
  });

  on(
    Events.ChannelUpdate,
    async (oldChannel: ChannelLike, newChannel: ChannelLike) => {
      if (!isGuildChannel(newChannel)) return;
      await publisher.publish(
        buildEnvelope({
          eventType: EVENT_NAMES.DiscordChannelUpdated,
          guildId: newChannel.guild.id,
          payload: {
            before: isGuildChannel(oldChannel) ? serializeChannel(oldChannel) : null,
            after: serializeChannel(newChannel),
          },
        }),
      );
    },
  );

  on(Events.ChannelDelete, async (channel: ChannelLike) => {
    if (!isGuildChannel(channel)) return;
    await publisher.publish(
      buildEnvelope({
        eventType: EVENT_NAMES.DiscordChannelDeleted,
        guildId: channel.guild.id,
        payload: { channel: serializeChannel(channel) },
      }),
    );
  });
}

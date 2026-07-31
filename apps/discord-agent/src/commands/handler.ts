/**
 * interactionCreate 핸들러.
 * Slash Command interaction을 ephemeral 응답으로 처리한다.
 */
import { Events, type ChatInputCommandInteraction, type Interaction } from "discord.js";
import type { SyncJobEnqueuer } from "../pipeline/sync-enqueuer.js";
import { t } from "./i18n.js";

async function handleCommand(
  interaction: ChatInputCommandInteraction,
  syncEnqueuer: SyncJobEnqueuer,
): Promise<void> {
  const locale = interaction.locale;
  switch (interaction.commandName) {
    case "dashboard":
      await interaction.reply({ content: t(locale, "dashboard.body"), ephemeral: true });
      break;
    case "status":
      await interaction.reply({ content: t(locale, "status.body"), ephemeral: true });
      break;
    case "sync": {
      // DM에서는 길드 동기화를 수행할 수 없다
      if (!interaction.guildId) {
        await interaction.reply({ content: t(locale, "sync.dm_unavailable"), ephemeral: true });
        break;
      }
      // 수동 재동기화 요청을 sync 큐에 적재 — 실제 수집은 worker가 수행
      await syncEnqueuer.enqueue({
        guildId: interaction.guildId,
        reason: "manual",
        requestedBy: interaction.user.id,
      });
      await interaction.reply({ content: t(locale, "sync.enqueued"), ephemeral: true });
      break;
    }
    case "privacy":
      await interaction.reply({ content: t(locale, "privacy.body"), ephemeral: true });
      break;
    default:
      await interaction.reply({ content: t(locale, "error.unknown"), ephemeral: true });
  }
}

export function registerInteractionHandler(
  on: (event: string, listener: (...args: any[]) => unknown) => void,
  syncEnqueuer: SyncJobEnqueuer,
): void {
  on(Events.InteractionCreate, async (interaction: Interaction) => {
    if (!interaction.isChatInputCommand()) return;
    try {
      await handleCommand(interaction, syncEnqueuer);
    } catch (error) {
      console.error(
        JSON.stringify({
          service: "discord-agent",
          level: "error",
          msg: "커맨드 처리 중 오류 발생",
          command: interaction.commandName,
          guild_id: interaction.guildId,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  });
}

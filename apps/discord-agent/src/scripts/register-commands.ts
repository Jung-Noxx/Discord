/**
 * 글로벌 Slash Command 등록 스크립트.
 * 실행: pnpm --filter @nullops/discord-agent register-commands
 *
 * 필수 환경변수: DISCORD_BOT_TOKEN, DISCORD_CLIENT_ID
 */
import { REST, Routes } from "discord.js";
import { COMMAND_DEFINITIONS } from "../commands/definitions.js";
import { requireEnv } from "../env.js";

async function main(): Promise<void> {
  const token = requireEnv("DISCORD_BOT_TOKEN");
  const clientId = requireEnv("DISCORD_CLIENT_ID");

  const rest = new REST({ version: "10" }).setToken(token);

  const body = COMMAND_DEFINITIONS.map((cmd) => ({
    name: cmd.name,
    description: cmd.description,
    description_localizations: cmd.descriptionLocalizations ?? {},
  }));

  console.log(`[커맨드 등록] 글로벌 커맨드 ${body.length}개를 등록합니다...`);
  await rest.put(Routes.applicationCommands(clientId), { body });
  console.log("[커맨드 등록] 완료되었습니다. (글로벌 전파까지 최대 1시간 소요될 수 있습니다)");
}

main().catch((error) => {
  console.error("[커맨드 등록] 실패:", error instanceof Error ? error.message : error);
  process.exit(1);
});

/**
 * Slash Command 정의 및 interactionCreate 처리.
 *
 * 커맨드: /dashboard /status /sync /privacy
 * 응답은 모두 ephemeral(본인에게만 표시)로 처리한다.
 */

export interface CommandDefinition {
  name: string;
  description: string;
  descriptionLocalizations?: Record<string, string>;
}

export const COMMAND_DEFINITIONS: CommandDefinition[] = [
  {
    name: "dashboard",
    description: "Open the NullOps dashboard",
    descriptionLocalizations: { ko: "NullOps 대시보드 링크를 표시합니다" },
  },
  {
    name: "status",
    description: "Show collection status summary",
    descriptionLocalizations: { ko: "수집 상태 요약을 표시합니다" },
  },
  {
    name: "sync",
    description: "Request a re-sync of this server",
    descriptionLocalizations: { ko: "이 서버의 재동기화를 요청합니다" },
  },
  {
    name: "privacy",
    description: "Show privacy policy link",
    descriptionLocalizations: { ko: "개인정보 처리방침 안내 링크를 표시합니다" },
  },
];

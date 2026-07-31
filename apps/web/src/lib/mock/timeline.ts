import type { LocalizedText } from "./types";

// API 연동 예정: GET /api/v1/guilds/:id/timeline 연결 전까지 사용하는 목업 데이터.
export type TimelineEventType =
  | "role_update"
  | "channel_create"
  | "channel_delete"
  | "permission_change"
  | "member_join"
  | "backup_create";

export interface TimelineDiff {
  field: string;
  before: string;
  after: string;
}

export interface TimelineEvent {
  id: string;
  type: TimelineEventType;
  actor: string;
  target: string;
  summary: LocalizedText;
  at: string;
  diff: TimelineDiff[] | null;
}

const events: TimelineEvent[] = [
  {
    id: "EVT-99213",
    type: "permission_change",
    actor: "null.admin",
    target: "role: Moderator",
    summary: { ko: "Moderator 역할의 권한이 변경되었습니다", en: "Permissions changed on role Moderator" },
    at: "2026-07-31T15:42:00Z",
    diff: [
      { field: "ManageChannels", before: "false", after: "true" },
      { field: "KickMembers", before: "true", after: "true" },
    ],
  },
  {
    id: "EVT-99201",
    type: "channel_create",
    actor: "void_runner",
    target: "#incident-response",
    summary: { ko: "새 텍스트 채널이 생성되었습니다", en: "A new text channel was created" },
    at: "2026-07-31T13:05:00Z",
    diff: null,
  },
  {
    id: "EVT-99188",
    type: "role_update",
    actor: "null.admin",
    target: "role: On-call",
    summary: { ko: "역할 색상과 표시 설정이 수정되었습니다", en: "Role color and display settings updated" },
    at: "2026-07-31T09:58:00Z",
    diff: [{ field: "color", before: "#5865F2", after: "#22ff88" }],
  },
  {
    id: "EVT-99170",
    type: "backup_create",
    actor: "system",
    target: "snapshot: daily",
    summary: { ko: "예약 스냅샷이 생성되었습니다", en: "Scheduled snapshot created" },
    at: "2026-07-31T03:00:00Z",
    diff: null,
  },
  {
    id: "EVT-99155",
    type: "channel_delete",
    actor: "void_runner",
    target: "#legacy-faq",
    summary: { ko: "채널이 삭제되었습니다", en: "A channel was deleted" },
    at: "2026-07-30T21:36:00Z",
    diff: null,
  },
  {
    id: "EVT-99140",
    type: "member_join",
    actor: "system",
    target: "user: rookie_dev",
    summary: { ko: "새 멤버가 서버에 참여했습니다", en: "A new member joined the server" },
    at: "2026-07-30T17:12:00Z",
    diff: null,
  },
];

export function getMockTimeline(_guildId: string): TimelineEvent[] {
  return events;
}

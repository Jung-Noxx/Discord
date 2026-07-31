// API 연동 예정: GET /api/v1/guilds/:id/permissions 연결 전까지 사용하는 목업 데이터.
export interface MockRole {
  id: string;
  name: string;
  color: string; // hex
  position: number;
  memberCount: number;
  isManaged?: boolean;
}

export type OverrideState = "allow" | "deny" | "inherit";

export interface MockChannelAccess {
  id: string;
  name: string;
  type: "text" | "voice" | "category";
  // roleId -> 오버라이드 상태. 없으면 inherit으로 간주한다.
  access: Record<string, OverrideState>;
}

export const mockRoles: MockRole[] = [
  { id: "r-admin", name: "Admin", color: "#22ff88", position: 6, memberCount: 4 },
  { id: "r-mod", name: "Moderator", color: "#3d9dff", position: 5, memberCount: 12 },
  { id: "r-oncall", name: "On-call", color: "#ffb224", position: 4, memberCount: 6 },
  { id: "r-bot", name: "NullOps Bot", color: "#a1a1aa", position: 3, memberCount: 1, isManaged: true },
  { id: "r-member", name: "Member", color: "#8b8b94", position: 2, memberCount: 1198 },
  { id: "r-everyone", name: "@everyone", color: "#52525b", position: 1, memberCount: 1284 },
];

export const mockChannels: MockChannelAccess[] = [
  {
    id: "c-announce", name: "announcements", type: "text",
    access: { "r-admin": "allow", "r-mod": "allow", "r-oncall": "deny", "r-bot": "allow", "r-member": "deny", "r-everyone": "deny" },
  },
  {
    id: "c-general", name: "general", type: "text",
    access: { "r-admin": "allow", "r-mod": "allow", "r-oncall": "allow", "r-bot": "allow", "r-member": "allow", "r-everyone": "allow" },
  },
  {
    id: "c-ops", name: "ops-private", type: "text",
    access: { "r-admin": "allow", "r-mod": "deny", "r-oncall": "allow", "r-bot": "inherit", "r-member": "deny", "r-everyone": "deny" },
  },
  {
    id: "c-incident", name: "incident-response", type: "text",
    access: { "r-admin": "allow", "r-mod": "allow", "r-oncall": "allow", "r-bot": "inherit", "r-member": "deny", "r-everyone": "deny" },
  },
  {
    id: "c-lounge", name: "voice-lounge", type: "voice",
    access: { "r-admin": "allow", "r-mod": "allow", "r-oncall": "allow", "r-bot": "deny", "r-member": "allow", "r-everyone": "allow" },
  },
];

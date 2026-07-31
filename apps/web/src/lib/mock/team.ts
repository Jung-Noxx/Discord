// API 연동 예정: GET /api/v1/orgs/:id/members 연결 전까지 사용하는 목업 데이터.
export type TeamRole = "owner" | "admin" | "operator" | "viewer";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  joinedAt: string;
}

export const mockTeamMembers: TeamMember[] = [
  { id: "u-01", name: "null.admin", email: "admin@teamnull.dev", role: "owner", joinedAt: "2026-05-02T09:00:00Z" },
  { id: "u-02", name: "void_runner", email: "runner@teamnull.dev", role: "admin", joinedAt: "2026-05-09T09:00:00Z" },
  { id: "u-03", name: "segfault", email: "segfault@teamnull.dev", role: "operator", joinedAt: "2026-06-14T09:00:00Z" },
  { id: "u-04", name: "nullptr", email: "nullptr@teamnull.dev", role: "viewer", joinedAt: "2026-07-01T09:00:00Z" },
];

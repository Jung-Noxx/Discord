// API 연동 예정: GET /api/v1/guilds 연결 전까지 사용하는 목업 데이터.
// Discord Snowflake는 불변 규칙(NFR-002)에 따라 항상 문자열로 유지한다.
export type CollectionStatus = "active" | "paused" | "error";

export interface MockServer {
  id: string;
  name: string;
  initials: string;
  memberCount: number;
  channelCount: number;
  roleCount: number;
  healthScore: number; // 0-100
  riskCounts: { critical: number; high: number; medium: number; low: number };
  collectionStatus: CollectionStatus;
  lastEventAt: string; // ISO 8601 (UTC)
}

export const mockServers: MockServer[] = [
  {
    id: "1122334455667788990",
    name: "TeamNull HQ",
    initials: "TN",
    memberCount: 1284,
    channelCount: 42,
    roleCount: 18,
    healthScore: 87,
    riskCounts: { critical: 1, high: 3, medium: 6, low: 9 },
    collectionStatus: "active",
    lastEventAt: "2026-07-31T15:42:00Z",
  },
  {
    id: "2233445566778899001",
    name: "NullOps Community",
    initials: "NC",
    memberCount: 8531,
    channelCount: 96,
    roleCount: 34,
    healthScore: 64,
    riskCounts: { critical: 2, high: 5, medium: 11, low: 14 },
    collectionStatus: "error",
    lastEventAt: "2026-07-31T11:07:00Z",
  },
  {
    id: "3344556677889900112",
    name: "Dev Playground",
    initials: "DP",
    memberCount: 57,
    channelCount: 12,
    roleCount: 7,
    healthScore: 93,
    riskCounts: { critical: 0, high: 1, medium: 2, low: 4 },
    collectionStatus: "paused",
    lastEventAt: "2026-07-29T09:15:00Z",
  },
];

export function getMockServer(guildId: string): MockServer {
  // 알 수 없는 guildId는 첫 번째 서버로 폴백한다 (목업 단계).
  return mockServers.find((s) => s.id === guildId) ?? mockServers[0]!;
}

export function totalOpenRisks(server: MockServer): number {
  const { critical, high, medium, low } = server.riskCounts;
  return critical + high + medium + low;
}

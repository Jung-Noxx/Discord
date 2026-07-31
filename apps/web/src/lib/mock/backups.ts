// API 연동 예정: GET /api/v1/guilds/:id/backups 연결 전까지 사용하는 목업 데이터.
export type SnapshotTrigger = "manual" | "scheduled";
export type SnapshotStatus = "completed" | "running" | "failed";

export interface BackupSnapshot {
  id: string;
  createdAt: string;
  trigger: SnapshotTrigger;
  status: SnapshotStatus;
  sizeMb: number;
  channelCount: number;
  roleCount: number;
}

const snapshots: BackupSnapshot[] = [
  { id: "SNP-20260731-0300", createdAt: "2026-07-31T03:00:00Z", trigger: "scheduled", status: "completed", sizeMb: 14.2, channelCount: 42, roleCount: 18 },
  { id: "SNP-20260730-1845", createdAt: "2026-07-30T18:45:00Z", trigger: "manual", status: "completed", sizeMb: 14.1, channelCount: 43, roleCount: 18 },
  { id: "SNP-20260730-0300", createdAt: "2026-07-30T03:00:00Z", trigger: "scheduled", status: "completed", sizeMb: 13.9, channelCount: 43, roleCount: 17 },
  { id: "SNP-20260729-0300", createdAt: "2026-07-29T03:00:00Z", trigger: "scheduled", status: "failed", sizeMb: 0, channelCount: 0, roleCount: 0 },
  { id: "SNP-20260728-0300", createdAt: "2026-07-28T03:00:00Z", trigger: "scheduled", status: "completed", sizeMb: 13.6, channelCount: 41, roleCount: 17 },
];

export function getMockBackups(_guildId: string): BackupSnapshot[] {
  return snapshots;
}

import type { LocalizedText } from "./types";

// API 연동 예정: GET /api/v1/guilds/:id/risks 연결 전까지 사용하는 목업 데이터.
export type RiskSeverity = "critical" | "high" | "medium" | "low";
export type RiskStatus = "open" | "in_progress" | "resolved" | "dismissed";

export interface RiskFinding {
  id: string;
  severity: RiskSeverity;
  status: RiskStatus;
  category: "permission" | "role" | "webhook" | "bot" | "channel";
  title: LocalizedText;
  description: LocalizedText;
  target: string;
  detectedAt: string;
}

const findings: RiskFinding[] = [
  {
    id: "FND-1042",
    severity: "critical",
    status: "open",
    category: "permission",
    title: { ko: "@everyone에 관리자급 권한 부여됨", en: "Admin-level permission granted to @everyone" },
    description: {
      ko: "기본 역할에 채널 관리 권한이 열려 있어 모든 멤버가 채널을 삭제할 수 있습니다.",
      en: "The default role can manage channels, allowing any member to delete channels.",
    },
    target: "#general",
    detectedAt: "2026-07-31T15:42:00Z",
  },
  {
    id: "FND-1038",
    severity: "high",
    status: "open",
    category: "webhook",
    title: { ko: "출처 불명 웹훅 3개 감지", en: "3 unknown webhooks detected" },
    description: {
      ko: "최근 감사 로그에 없는 웹훅이 생성되어 있습니다. 생성자 확인이 필요합니다.",
      en: "Webhooks were created without matching audit log entries. Verify the creators.",
    },
    target: "#announcements",
    detectedAt: "2026-07-31T09:20:00Z",
  },
  {
    id: "FND-1031",
    severity: "high",
    status: "in_progress",
    category: "role",
    title: { ko: "역할 계층 상단에 미검증 봇 역할", en: "Unverified bot role near top of hierarchy" },
    description: {
      ko: "관리 역할 바로 아래에 위치한 봇 역할이 서버 전체 권한을 상속할 수 있습니다.",
      en: "A bot role just below admin roles may inherit server-wide permissions.",
    },
    target: "role: AutoMod-X",
    detectedAt: "2026-07-30T22:11:00Z",
  },
  {
    id: "FND-1027",
    severity: "medium",
    status: "open",
    category: "channel",
    title: { ko: "비공개 채널 권한 오버라이드 불일치", en: "Private channel override mismatch" },
    description: {
      ko: "카테고리와 채널의 권한 오버라이드가 달라 의도하지 않은 접근이 가능합니다.",
      en: "Category and channel overrides diverge, allowing unintended access.",
    },
    target: "#ops-private",
    detectedAt: "2026-07-30T14:03:00Z",
  },
  {
    id: "FND-1019",
    severity: "medium",
    status: "resolved",
    category: "bot",
    title: { ko: "과도한 권한을 가진 봇", en: "Bot with excessive permissions" },
    description: {
      ko: "사용하지 않는 관리자 권한이 회수되었습니다.",
      en: "Unused administrator permission was revoked.",
    },
    target: "bot: LegacyGreeter",
    detectedAt: "2026-07-28T18:45:00Z",
  },
  {
    id: "FND-1011",
    severity: "low",
    status: "dismissed",
    category: "permission",
    title: { ko: "만료된 초대 링크 다수", en: "Many expired invite links" },
    description: {
      ko: "보안 영향이 낮아 정책상 무시 처리했습니다.",
      en: "Dismissed per policy due to low security impact.",
    },
    target: "invites",
    detectedAt: "2026-07-27T08:30:00Z",
  },
];

export function getMockRisks(_guildId: string): RiskFinding[] {
  // 목업 단계에서는 서버와 무관하게 동일한 Finding 목록을 반환한다.
  return findings;
}

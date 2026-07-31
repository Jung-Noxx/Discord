/**
 * 간단한 i18n 헬퍼.
 * interaction.locale이 "ko"로 시작하면 한국어, 아니면 영어를 반환한다.
 * Phase 1에서 정식 i18n 프레임워크로 교체 가능.
 */

type MessageKey =
  | "dashboard.body"
  | "status.body"
  | "sync.enqueued"
  | "sync.dm_unavailable"
  | "privacy.body"
  | "error.unknown";

const MESSAGES: Record<"ko" | "en", Record<MessageKey, string>> = {
  ko: {
    "dashboard.body": "NullOps 대시보드: https://dashboard.nullops.app",
    "status.body": "수집 상태: 정상 동작 중입니다. (상세 지표는 Phase 1에서 제공 예정)",
    "sync.enqueued": "재동기화 요청이 큐에 적재되었습니다. 완료까지 다소 시간이 걸릴 수 있습니다.",
    "sync.dm_unavailable": "이 명령은 서버(길드) 안에서만 사용할 수 있습니다.",
    "privacy.body": "개인정보 처리방침: https://nullops.app/privacy",
    "error.unknown": "알 수 없는 명령입니다.",
  },
  en: {
    "dashboard.body": "NullOps dashboard: https://dashboard.nullops.app",
    "status.body": "Collection status: operating normally. (Detailed metrics coming in Phase 1)",
    "sync.enqueued": "Re-sync request has been enqueued. It may take a while to complete.",
    "sync.dm_unavailable": "This command can only be used inside a server (guild).",
    "privacy.body": "Privacy policy: https://nullops.app/privacy",
    "error.unknown": "Unknown command.",
  },
};

export function t(locale: string | null | undefined, key: MessageKey): string {
  const lang = locale?.startsWith("ko") ? "ko" : "en";
  return MESSAGES[lang][key];
}

// 다국어 목업 텍스트 공통 타입. 실제 API 응답은 코드만 주고 문구는 메시지 파일에서 해결할 예정.
export interface LocalizedText {
  ko: string;
  en: string;
}

export function pick(text: LocalizedText, locale: string): string {
  return locale === "en" ? text.en : text.ko;
}

export function formatDateTime(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "ko-KR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC", // NFR-001: UTC 저장, 표시 시간대 변환은 추후 사용자 설정 연동
  }).format(new Date(iso));
}

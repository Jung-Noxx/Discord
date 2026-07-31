/**
 * NullOps API 공통 타입.
 * 오류 응답은 기획서 §14.1에 따라 snake_case 키(code, message, details, request_id)를 사용한다.
 */

/** API 오류 응답 형식 */
export interface ApiError {
  /** 기계 판독용 오류 코드 (예: "GUILD_NOT_INSTALLED") */
  code: string;
  /** 사람이 읽을 수 있는 오류 메시지 */
  message: string;
  /** 추가 오류 상세 (필드 오류 등) */
  details?: Record<string, unknown>;
  /** 요청 추적 ID */
  request_id: string;
}

/** 커서 기반 페이지네이션 요청 */
export interface CursorPaginationRequest {
  /** 다음 페이지 커서 (첫 페이지는 생략) */
  cursor?: string;
  /** 페이지 크기 */
  limit: number;
}

/** 커서 기반 페이지네이션 응답 */
export interface CursorPaginationResponse<TItem> {
  /** 현재 페이지 항목 */
  items: TItem[];
  /** 다음 페이지 커서. 더 이상 없으면 null */
  nextCursor: string | null;
}

/** 세션/OAuth 관련 상수 */

/** 브라우저 세션 쿠키 이름 */
export const SESSION_COOKIE_NAME = 'nullops_session';

/** OAuth state 검증용 단기 쿠키 이름 */
export const OAUTH_STATE_COOKIE_NAME = 'nullops_oauth_state';

/** 세션 만료: 7일 (초) */
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

/** OAuth state 쿠키 만료: 5분 (밀리초) */
export const OAUTH_STATE_COOKIE_MAX_AGE_MS = 5 * 60 * 1000;

/** 쿠키 공통 옵션 — Secure는 프로덕션에서만 켠다 (기획서 §15) */
export function baseCookieOptions(): {
  httpOnly: boolean;
  sameSite: 'lax';
  secure: boolean;
  path: string;
} {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  };
}

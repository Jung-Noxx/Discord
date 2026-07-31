/**
 * Discord Snowflake 브랜드 타입.
 *
 * NFR-002: Discord Snowflake(ID)는 64비트 정수로 JavaScript number의
 * 안전 정수 범위(2^53)를 초과할 수 있으므로, 어떤 경우에도 number/BigInt로
 * 변환하지 않고 반드시 문자열로만 다룬다.
 * (DB 저장 역시 String 컬럼 사용 — @nullops/database 스키마 참조)
 */
export type DiscordSnowflake = string & { readonly __brand: 'DiscordSnowflake' };

/** 문자열을 Snowflake로 표시하는 캐스팅 헬퍼 (검증 없음 — 신뢰된 출처 전용) */
export function asDiscordSnowflake(value: string): DiscordSnowflake {
  return value as DiscordSnowflake;
}

/** Snowflake 형식(17~20자리 숫자 문자열) 간이 검증 */
export function isDiscordSnowflake(value: string): value is DiscordSnowflake {
  return /^\d{17,20}$/.test(value);
}

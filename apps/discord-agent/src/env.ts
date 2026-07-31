/**
 * 환경변수 로딩 유틸.
 * 필수값이 없으면 명확한 한국어 에러와 함께 프로세스를 종료한다.
 */

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    // eslint-disable-next-line no-console
    console.error(`[환경변수 오류] 필수 환경변수 ${name}이(가) 설정되어 있지 않습니다. 프로세스를 종료합니다.`);
    process.exit(1);
  }
  return value;
}

export function optionalEnv(name: string, defaultValue: string): string {
  const value = process.env[name];
  return value && value.trim() !== "" ? value : defaultValue;
}

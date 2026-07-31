import { randomBytes } from 'node:crypto';

/**
 * 조직 slug 생성: 이름을 소문자 slug 형태로 변환하고 충돌 방지용 무작위 접미사를 붙인다.
 * (Phase 2에서 사용자 지정 slug 입력을 받으면 유니크 검증 로직으로 교체)
 */
export function generateSlug(name: string): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'org';
  return `${base}-${randomBytes(3).toString('hex')}`;
}

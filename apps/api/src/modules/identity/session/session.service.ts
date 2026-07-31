import { createHmac, timingSafeEqual } from 'node:crypto';
import { Injectable, OnModuleInit } from '@nestjs/common';
import { SESSION_TTL_SECONDS } from './session.constants';

/** 세션 JWT 페이로드 */
export interface SessionPayload {
  /** 사용자 id (users.id) */
  sub: string;
  /** 소속 조직 id 목록 */
  orgIds: string[];
  iat: number;
  exp: number;
}

/** 세션 서명용 비밀 키를 읽는다. 없으면 서버 설정 오류이므로 즉시 실패시킨다 */
function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error('SESSION_SECRET 환경 변수가 설정되지 않았습니다. 세션 서명용 비밀 값을 설정해 주세요.');
  }
  return secret;
}

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): Buffer {
  return Buffer.from(input, 'base64url');
}

/**
 * 세션 서비스 — 서명된 JWT(HS256) 기반 브라우저 세션 발급/검증.
 * 페이로드: { sub: userId, orgIds: string[] }, 만료 7일 (기획서 §15).
 * 외부 라이브러리 없이 node:crypto HMAC-SHA256으로 서명한다.
 */
@Injectable()
export class SessionService implements OnModuleInit {
  onModuleInit(): void {
    // 부팅 시점에 비밀 키 누락을 빠르게 드러낸다
    getSessionSecret();
  }

  /** 세션 토큰을 발급한다 */
  issue(userId: string, orgIds: string[]): string {
    const now = Math.floor(Date.now() / 1000);
    const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = base64UrlEncode(
      JSON.stringify({
        sub: userId,
        orgIds,
        iat: now,
        exp: now + SESSION_TTL_SECONDS,
      } satisfies SessionPayload),
    );
    const signature = this.sign(`${header}.${payload}`);
    return `${header}.${payload}.${signature}`;
  }

  /**
   * 세션 토큰을 검증한다.
   * 서명 불일치·형식 오류·만료 시 null을 반환한다 (예외를 던지지 않는다).
   */
  verify(token: string): SessionPayload | null {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts as [string, string, string];

    // 서명 검증 (타이밍 공격 방지를 위해 상수 시간 비교)
    const expected = this.sign(`${header}.${payload}`);
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

    let parsed: SessionPayload;
    try {
      parsed = JSON.parse(base64UrlDecode(payload).toString('utf8')) as SessionPayload;
    } catch {
      return null;
    }
    if (typeof parsed.sub !== 'string' || !Array.isArray(parsed.orgIds)) return null;
    if (typeof parsed.exp !== 'number' || parsed.exp <= Math.floor(Date.now() / 1000)) return null;
    return parsed;
  }

  private sign(data: string): string {
    return createHmac('sha256', getSessionSecret()).update(data).digest('base64url');
  }
}

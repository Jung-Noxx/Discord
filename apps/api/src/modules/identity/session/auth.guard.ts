import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { SessionService } from './session.service';
import { SESSION_COOKIE_NAME } from './session.constants';

/** 인증된 요청 사용자 — AuthGuard가 req.user에 주입한다 */
export interface AuthenticatedUser {
  userId: string;
  orgIds: string[];
}

/** req.user가 주입된 Express Request */
export interface AuthenticatedRequest extends Request {
  user: AuthenticatedUser;
}

/** Cookie 헤더에서 특정 쿠키 값을 꺼낸다 */
export function readCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    if (pair.slice(0, idx).trim() === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

/**
 * 인증 가드 — nullops_session 쿠키의 세션 JWT를 검증하고 req.user를 주입한다.
 * 실패 시 401 UNAUTHORIZED (전역 오류 형식 준수).
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly sessionService: SessionService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request>();
    const token = readCookie(req.headers.cookie, SESSION_COOKIE_NAME);
    const payload = token ? this.sessionService.verify(token) : null;
    if (!payload) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: '로그인이 필요합니다.',
      });
    }
    (req as AuthenticatedRequest).user = { userId: payload.sub, orgIds: payload.orgIds };
    return true;
  }
}

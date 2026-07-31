import { UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { AuthGuard, readCookie } from './auth.guard';
import type { AuthenticatedRequest } from './auth.guard';
import { SessionService } from './session.service';

/** ExecutionContext 목 — 주어진 헤더로 HTTP 요청을 흉낸다 */
function createContext(headers: Record<string, string>): { ctx: ExecutionContext; req: Request } {
  const req = { headers } as unknown as Request;
  const ctx = {
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
  return { ctx, req };
}

describe('AuthGuard', () => {
  const ORIGINAL_SECRET = process.env.SESSION_SECRET;
  let sessionService: SessionService;
  let guard: AuthGuard;

  beforeEach(() => {
    process.env.SESSION_SECRET = 'test-session-secret';
    sessionService = new SessionService();
    guard = new AuthGuard(sessionService);
  });

  afterEach(() => {
    process.env.SESSION_SECRET = ORIGINAL_SECRET;
  });

  it('세션 쿠키가 없으면 401 UNAUTHORIZED를 던진다', () => {
    const { ctx } = createContext({});
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
    try {
      guard.canActivate(ctx);
    } catch (e) {
      const body = (e as UnauthorizedException).getResponse() as Record<string, unknown>;
      expect(body.code).toBe('UNAUTHORIZED');
    }
  });

  it('토큰이 유효하지 않으면 401을 던진다', () => {
    const { ctx } = createContext({ cookie: 'nullops_session=garbage.token.here' });
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });

  it('유효한 세션 쿠키면 req.user를 주입하고 통과한다', () => {
    const token = sessionService.issue('user-1', ['org-1']);
    const { ctx, req } = createContext({ cookie: `nullops_session=${token}` });

    expect(guard.canActivate(ctx)).toBe(true);
    expect((req as AuthenticatedRequest).user).toEqual({ userId: 'user-1', orgIds: ['org-1'] });
  });

  it('다른 쿠키들 사이에서도 세션 쿠키를 찾는다', () => {
    const token = sessionService.issue('user-2', []);
    const { ctx, req } = createContext({
      cookie: `foo=bar; nullops_session=${token}; theme=dark`,
    });
    expect(guard.canActivate(ctx)).toBe(true);
    expect((req as AuthenticatedRequest).user.userId).toBe('user-2');
  });
});

describe('readCookie', () => {
  it('쿠키 헤더에서 값을 꺼낸다', () => {
    expect(readCookie('a=1; b=2', 'b')).toBe('2');
  });

  it('없으면 null을 반환한다', () => {
    expect(readCookie('a=1', 'b')).toBeNull();
    expect(readCookie(undefined, 'a')).toBeNull();
  });
});

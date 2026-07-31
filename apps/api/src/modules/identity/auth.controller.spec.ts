import { BadRequestException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthController } from './auth.controller';
import type { AuthService } from './auth.service';
import { SessionService } from './session/session.service';

/** Express Response 목 — cookie/clearCookie/redirect/json 체이닝만 흉낸다 */
function createResMock() {
  return {
    cookie: jest.fn(),
    clearCookie: jest.fn(),
    redirect: jest.fn(),
    json: jest.fn(),
  } as unknown as Response & {
    cookie: jest.Mock;
    clearCookie: jest.Mock;
    redirect: jest.Mock;
    json: jest.Mock;
  };
}

function createReqMock(cookie?: string): Request {
  return { headers: cookie ? { cookie } : {} } as unknown as Request;
}

describe('AuthController', () => {
  const ORIGINAL_ENV = { ...process.env };
  let authService: {
    buildAuthorizeUrl: jest.Mock;
    handleCallback: jest.Mock;
    getMe: jest.Mock;
  };
  let sessionService: SessionService;
  let controller: AuthController;

  beforeEach(() => {
    process.env.SESSION_SECRET = 'test-session-secret';
    process.env.WEB_APP_URL = 'http://localhost:3000';
    authService = {
      buildAuthorizeUrl: jest.fn().mockReturnValue('https://discord.com/oauth2/authorize?x=1'),
      handleCallback: jest.fn(),
      getMe: jest.fn(),
    };
    sessionService = new SessionService();
    controller = new AuthController(authService as unknown as AuthService, sessionService);
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
  });

  describe('GET /auth/discord', () => {
    it('state 쿠키를 심고 Discord authorize URL로 302 리다이렉트한다', () => {
      const res = createResMock();
      controller.login(res);

      expect(res.cookie).toHaveBeenCalledWith(
        'nullops_oauth_state',
        expect.any(String),
        expect.objectContaining({ httpOnly: true, sameSite: 'lax', maxAge: 5 * 60 * 1000 }),
      );
      const state = res.cookie.mock.calls[0][1] as string;
      expect(authService.buildAuthorizeUrl).toHaveBeenCalledWith(state);
      expect(res.redirect).toHaveBeenCalledWith(
        302,
        'https://discord.com/oauth2/authorize?x=1',
      );
    });
  });

  describe('GET /auth/discord/callback', () => {
    it('state 쿠키가 없거나 불일치하면 400 OAUTH_STATE_MISMATCH를 던진다', async () => {
      const res = createResMock();

      // 쿠키 없음
      await expect(
        controller.callback('code', 'state-1', createReqMock(), res),
      ).rejects.toMatchObject({
        response: { code: 'OAUTH_STATE_MISMATCH' },
      });

      // 쿠키와 불일치
      await expect(
        controller.callback('code', 'state-1', createReqMock('nullops_oauth_state=other'), res),
      ).rejects.toBeInstanceOf(BadRequestException);

      // Discord API는 호출되지 않아야 한다
      expect(authService.handleCallback).not.toHaveBeenCalled();
    });

    it('code가 없으면 400 OAUTH_CODE_MISSING을 던진다', async () => {
      const res = createResMock();
      await expect(
        controller.callback(undefined, 's1', createReqMock('nullops_oauth_state=s1'), res),
      ).rejects.toMatchObject({ response: { code: 'OAUTH_CODE_MISSING' } });
    });

    it('정상 콜백이면 세션 쿠키를 심고 대시보드로 리다이렉트한다', async () => {
      authService.handleCallback.mockResolvedValue({ userId: 'user-1', orgIds: ['org-1'] });
      const res = createResMock();

      await controller.callback('code', 's1', createReqMock('nullops_oauth_state=s1'), res);

      expect(authService.handleCallback).toHaveBeenCalledWith('code');
      expect(res.cookie).toHaveBeenCalledWith(
        'nullops_session',
        expect.any(String),
        expect.objectContaining({ httpOnly: true, sameSite: 'lax' }),
      );
      // 발급된 세션 토큰은 검증 가능해야 한다
      const token = res.cookie.mock.calls.find((c) => c[0] === 'nullops_session')![1] as string;
      expect(sessionService.verify(token)?.sub).toBe('user-1');
      expect(res.redirect).toHaveBeenCalledWith(302, 'http://localhost:3000/dashboard');
    });
  });

  describe('POST /auth/logout', () => {
    it('세션 쿠키를 삭제한다', () => {
      const res = createResMock();
      controller.logout(res);
      expect(res.clearCookie).toHaveBeenCalledWith(
        'nullops_session',
        expect.objectContaining({ httpOnly: true }),
      );
      expect(res.json).toHaveBeenCalled();
    });
  });

  describe('GET /me', () => {
    it('인증된 사용자의 프로필과 조직 목록을 반환한다', async () => {
      const me = {
        user: { id: 'user-1', email: 'a@b.c', displayName: '테스터' },
        organizations: [{ id: 'org-1', name: '테스터의 조직', role: 'owner' }],
      };
      authService.getMe.mockResolvedValue(me);

      const result = await controller.me({ userId: 'user-1', orgIds: ['org-1'] });

      expect(authService.getMe).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(me);
    });

    it('사용자가 존재하지 않으면 401을 던진다', async () => {
      authService.getMe.mockResolvedValue(null);
      await expect(controller.me({ userId: 'ghost', orgIds: [] })).rejects.toMatchObject({
        response: { code: 'UNAUTHORIZED' },
      });
    });
  });
});

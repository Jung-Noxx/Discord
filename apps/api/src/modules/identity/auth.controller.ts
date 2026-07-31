import { randomBytes, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  Controller,
  Get,
  Post,
  Query,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { SessionService } from './session/session.service';
import {
  baseCookieOptions,
  OAUTH_STATE_COOKIE_MAX_AGE_MS,
  OAUTH_STATE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
} from './session/session.constants';
import { AuthGuard, readCookie } from './session/auth.guard';
import { CurrentUser } from './session/current-user.decorator';
import type { AuthenticatedUser } from './session/auth.guard';

/**
 * 인증 컨트롤러 — Discord OAuth2 로그인, 로그아웃, 내 정보 조회 (기획서 §15).
 * - 세션은 HttpOnly + SameSite=Lax 쿠키(nullops_session)로 유지한다.
 * - state는 단기 쿠키(nullops_oauth_state, 5분)에 저장해 콜백에서 검증한다.
 */
@Controller()
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly sessionService: SessionService,
  ) {}

  /** GET /api/v1/auth/discord — Discord authorize URL로 리다이렉트 */
  @Get('auth/discord')
  login(@Res() res: Response): void {
    const state = randomBytes(16).toString('hex');
    res.cookie(OAUTH_STATE_COOKIE_NAME, state, {
      ...baseCookieOptions(),
      maxAge: OAUTH_STATE_COOKIE_MAX_AGE_MS,
    });
    res.redirect(302, this.authService.buildAuthorizeUrl(state));
  }

  /** GET /api/v1/auth/discord/callback — state 검증 후 로그인 처리, 웹 대시보드로 리다이렉트 */
  @Get('auth/discord/callback')
  async callback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    // state 쿠키와 쿼리 state가 일치해야 한다 (CSRF 방지)
    const stateCookie = readCookie(req.headers.cookie, OAUTH_STATE_COOKIE_NAME);
    res.clearCookie(OAUTH_STATE_COOKIE_NAME, baseCookieOptions());
    if (!state || !stateCookie || !this.safeEqual(state, stateCookie)) {
      throw new BadRequestException({
        code: 'OAUTH_STATE_MISMATCH',
        message: '로그인 상태 검증에 실패했습니다. 다시 로그인해 주세요.',
      });
    }
    if (!code) {
      throw new BadRequestException({
        code: 'OAUTH_CODE_MISSING',
        message: 'Discord 인증 코드가 없습니다. 다시 로그인해 주세요.',
      });
    }

    const { userId, orgIds } = await this.authService.handleCallback(code);

    // 세션 쿠키 발급 후 웹 대시보드로 이동
    const token = this.sessionService.issue(userId, orgIds);
    res.cookie(SESSION_COOKIE_NAME, token, {
      ...baseCookieOptions(),
      maxAge: SESSION_TTL_SECONDS * 1000,
    });
    const webAppUrl = process.env.WEB_APP_URL ?? 'http://localhost:3000';
    res.redirect(302, `${webAppUrl}/dashboard`);
  }

  /** POST /api/v1/auth/logout — 세션 쿠키 삭제 */
  @Post('auth/logout')
  logout(@Res() res: Response): void {
    res.clearCookie(SESSION_COOKIE_NAME, baseCookieOptions());
    res.json({ message: '로그아웃되었습니다.' });
  }

  /** GET /api/v1/me — 로그인 사용자 프로필 + 소속 조직 */
  @Get('me')
  @UseGuards(AuthGuard)
  async me(@CurrentUser() user: AuthenticatedUser) {
    const result = await this.authService.getMe(user.userId);
    if (!result) {
      // 세션은 유효하지만 사용자가 존재하지 않는 경우
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: '사용자 정보를 찾을 수 없습니다. 다시 로그인해 주세요.',
      });
    }
    return result;
  }

  /** 상수 시간 문자열 비교 (타이밍 공격 방지) */
  private safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
  }
}

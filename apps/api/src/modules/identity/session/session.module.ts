import { Global, Module } from '@nestjs/common';
import { SessionService } from './session.service';

/**
 * 세션 모듈 — 세션 JWT 발급/검증.
 * AuthGuard가 여러 모듈에서 사용되므로 전역 모듈로 등록한다.
 */
@Global()
@Module({
  providers: [SessionService],
  exports: [SessionService],
})
export class SessionModule {}

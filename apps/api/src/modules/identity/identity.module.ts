import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SessionModule } from './session/session.module';

/**
 * 아이덴티티(Identity) 모듈.
 * 책임: Discord OAuth2 로그인, 세션/토큰 발급, 사용자 프로필 동기화.
 */
@Module({
  imports: [SessionModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class IdentityModule {}

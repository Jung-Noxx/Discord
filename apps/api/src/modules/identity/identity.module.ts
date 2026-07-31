import { Module } from '@nestjs/common';

/**
 * 아이덴티티(Identity) 모듈.
 * 책임: Discord OAuth2 로그인, 세션/토큰 발급, 사용자 프로필 동기화.
 * Phase 0: 셸만 존재, 라우트 없음.
 */
@Module({})
export class IdentityModule {}

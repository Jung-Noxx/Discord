import { Module } from '@nestjs/common';

/**
 * 권한 엔진(Permission Engine) 모듈.
 * 책임: 채널 오버라이드·역할 계층을 반영한 유효 권한 계산, 권한 시뮬레이션.
 * Phase 0: 셸만 존재, 라우트 없음.
 */
@Module({})
export class PermissionEngineModule {}

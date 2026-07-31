import { Module } from '@nestjs/common';

/**
 * 리스크 엔진(Risk Engine) 모듈.
 * 책임: 위험 권한(관리자, 웹후크, 봇 권한 등) 탐지, 리스크 스코어링 및 알림 트리거.
 * Phase 0: 셸만 존재, 라우트 없음.
 */
@Module({})
export class RiskEngineModule {}

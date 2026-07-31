import { Module } from '@nestjs/common';

/**
 * 변경 추적(Change Tracking) 모듈.
 * 책임: 변경 이벤트 타임라인 조회, before/after diff, correlation_id 기반 상관관계 분석.
 * Phase 0: 셸만 존재, 라우트 없음.
 */
@Module({})
export class ChangeTrackingModule {}

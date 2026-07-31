import { Module } from '@nestjs/common';

/**
 * 빌링(Billing) 모듈.
 * 책임: 요금제·구독 상태 관리, 테넌트별 사용량 집계, 결제 연동.
 * Phase 0: 셸만 존재, 라우트 없음.
 */
@Module({})
export class BillingModule {}

import { Module } from '@nestjs/common';

/**
 * 수집기(Collector) 모듈.
 * 책임: Gateway 이벤트 수집 상태 조회, 길드 재동기화(resync) 요청 접수.
 * Phase 0: 셸만 존재, 라우트 없음.
 */
@Module({})
export class CollectorModule {}

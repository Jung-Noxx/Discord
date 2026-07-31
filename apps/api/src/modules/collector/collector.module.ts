import { Module } from '@nestjs/common';
import { CollectorController } from './collector.controller';
import { CollectorService } from './collector.service';

/**
 * 수집기(Collector) 모듈.
 * 책임: Gateway 이벤트 수집 상태 조회, 길드 재동기화(resync) 요청 접수.
 */
@Module({
  controllers: [CollectorController],
  providers: [CollectorService],
})
export class CollectorModule {}

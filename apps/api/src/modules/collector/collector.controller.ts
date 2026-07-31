import { Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import type { CollectorStatus } from '@nullops/contracts';
import { CollectorService } from './collector.service';

/**
 * 수집기(Collector) API.
 * 책임: 길드별 수집 상태 조회, 수동 재동기화 요청 접수.
 * TODO(Phase 2): 인증(OAuth) 도입 후 요청 사용자의 조직 스코프 검증을 추가한다.
 */
@Controller('guilds/:guildId')
export class CollectorController {
  constructor(private readonly collectorService: CollectorService) {}

  /** GET /api/v1/guilds/:guildId/collector-status — 기능별 수집 가용 상태 */
  @Get('collector-status')
  getCollectorStatus(@Param('guildId') guildId: string): Promise<CollectorStatus> {
    return this.collectorService.getCollectorStatus(guildId);
  }

  /** POST /api/v1/guilds/:guildId/sync — 수동 재동기화 요청 (202 Accepted) */
  @Post('sync')
  @HttpCode(202)
  requestSync(@Param('guildId') guildId: string): Promise<{ queued: true }> {
    return this.collectorService.requestSync(guildId);
  }
}

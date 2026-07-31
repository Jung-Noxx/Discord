import { Controller, Get } from '@nestjs/common';
import {
  GuildInstallationsService,
  InstallUrlResponse,
} from './guild-installations.service';

/**
 * 길드 설치(Guild Installations) API.
 * 책임: Discord App(봇) 설치 플로우 지원.
 * (설치 해제 DELETE는 Phase 1 범위 밖 — 후속 Phase에서 구현)
 */
@Controller('guild-installations')
export class GuildInstallationsController {
  constructor(private readonly guildInstallationsService: GuildInstallationsService) {}

  /** GET /api/v1/guild-installations/install-url — 봇 설치 URL 생성 */
  @Get('install-url')
  getInstallUrl(): InstallUrlResponse {
    return this.guildInstallationsService.buildInstallUrl();
  }
}

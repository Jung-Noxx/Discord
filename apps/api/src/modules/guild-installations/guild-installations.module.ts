import { Module } from '@nestjs/common';
import { GuildInstallationsController } from './guild-installations.controller';
import { GuildInstallationsService } from './guild-installations.service';

/**
 * 길드 설치(Guild Installations) 모듈.
 * 책임: Discord App(봇) 설치 플로우, 설치된 길드의 권한/Intent 상태 관리.
 */
@Module({
  controllers: [GuildInstallationsController],
  providers: [GuildInstallationsService],
})
export class GuildInstallationsModule {}

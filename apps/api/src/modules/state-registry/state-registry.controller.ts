import { Controller, Get, Param, Query } from '@nestjs/common';
import type { CursorPaginationResponse } from '@nullops/contracts';
import {
  GuildListItem,
  GuildOverview,
  MemberListItem,
  StateRegistryService,
} from './state-registry.service';
import { ListMembersQueryDto } from './dto/list-members-query.dto';

/**
 * 상태 레지스트리(State Registry) API.
 * 책임: 현재 Guild/Role/Channel/Member의 최신 상태 조회.
 * TODO(Phase 2): 인증(OAuth) 도입 후 요청 사용자의 조직 스코프로 응답을 제한한다.
 */
@Controller('guilds')
export class StateRegistryController {
  constructor(private readonly stateRegistryService: StateRegistryService) {}

  /** GET /api/v1/guilds — 설치된 Discord 서버 목록 */
  @Get()
  listGuilds(): Promise<GuildListItem[]> {
    return this.stateRegistryService.listGuilds();
  }

  /** GET /api/v1/guilds/:guildId — 길드 개요 (역할/채널/멤버 수 집계 포함) */
  @Get(':guildId')
  getGuild(@Param('guildId') guildId: string): Promise<GuildOverview> {
    return this.stateRegistryService.getGuildOverview(guildId);
  }

  /** GET /api/v1/guilds/:guildId/roles — 역할 목록 */
  @Get(':guildId/roles')
  listRoles(@Param('guildId') guildId: string) {
    return this.stateRegistryService.listRoles(guildId);
  }

  /** GET /api/v1/guilds/:guildId/channels — 채널 목록 */
  @Get(':guildId/channels')
  listChannels(@Param('guildId') guildId: string) {
    return this.stateRegistryService.listChannels(guildId);
  }

  /** GET /api/v1/guilds/:guildId/members — 멤버 목록 (커서 페이지네이션) */
  @Get(':guildId/members')
  listMembers(
    @Param('guildId') guildId: string,
    @Query() query: ListMembersQueryDto,
  ): Promise<CursorPaginationResponse<MemberListItem>> {
    return this.stateRegistryService.listMembers(guildId, query.cursor, query.limit);
  }
}

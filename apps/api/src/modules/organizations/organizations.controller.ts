import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { OrganizationsService } from './organizations.service';
import { AuthGuard } from '../identity/session/auth.guard';
import type { AuthenticatedUser } from '../identity/session/auth.guard';
import { CurrentUser } from '../identity/session/current-user.decorator';

/**
 * 조직(테넌트) API.
 * 모든 라우트는 인증이 필요하며, 목록은 요청 사용자의 멤버십 스코프로 제한된다.
 */
@Controller('organizations')
@UseGuards(AuthGuard)
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  /** GET /api/v1/organizations — 내가 속한 조직 목록 */
  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.organizationsService.listForUser(user.userId);
  }

  /** POST /api/v1/organizations — 조직 생성 (생성자는 owner 멤버십으로 등록) */
  @Post()
  create(@Body() dto: CreateOrganizationDto, @CurrentUser() user: AuthenticatedUser) {
    return this.organizationsService.create(dto, user.userId);
  }
}

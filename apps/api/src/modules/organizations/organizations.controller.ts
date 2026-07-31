import { Body, Controller, Get, Post } from '@nestjs/common';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { OrganizationsService } from './organizations.service';

/**
 * 조직(테넌트) API.
 * TODO(Phase 2): 인증 도입 후 GET은 요청 사용자의 멤버십 스코프로 제한하고,
 *                POST는 생성자를 owner 멤버십으로 등록한다.
 */
@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  /** GET /api/v1/organizations — 조직 목록 (Phase 1: 전체 반환) */
  @Get()
  list() {
    return this.organizationsService.list();
  }

  /** POST /api/v1/organizations — 조직 생성 */
  @Post()
  create(@Body() dto: CreateOrganizationDto) {
    return this.organizationsService.create(dto);
  }
}

import { Body, Controller, Get, Post } from '@nestjs/common';
import { CreateOrganizationDto } from './dto/create-organization.dto';

/**
 * 조직(테넌트) API.
 * Phase 0: 최소 셸 — 실제 로직은 @nullops/database 연동 후 구현.
 */
@Controller('organizations')
export class OrganizationsController {
  /** GET /api/v1/organizations — 내 조직 목록 */
  @Get()
  list(): unknown[] {
    // TODO: 인증된 사용자의 조직 멤버십 기준으로 DB 조회
    return [];
  }

  /** POST /api/v1/organizations — 조직 생성 (현재는 DTO 검증만) */
  @Post()
  create(@Body() dto: CreateOrganizationDto): CreateOrganizationDto {
    // TODO: 조직 생성 + 생성자를 owner 멤버십으로 등록
    return dto;
  }
}

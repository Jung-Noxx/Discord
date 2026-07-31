import { Module } from '@nestjs/common';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';

/**
 * 조직(Organizations) 모듈.
 * 책임: 조직(테넌트) 생성·조회, 멤버십 관리, RBAC(역할 기반 접근 제어).
 */
@Module({
  controllers: [OrganizationsController],
  providers: [OrganizationsService],
})
export class OrganizationsModule {}

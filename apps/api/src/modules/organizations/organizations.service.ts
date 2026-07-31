import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { generateSlug } from '../../common/utils/slug.util';
import { CreateOrganizationDto } from './dto/create-organization.dto';

/**
 * 조직(테넌트) 서비스.
 * Phase 2: 목록은 요청 사용자의 멤버십 스코프로 제한하고,
 * 생성 시 생성자를 owner 멤버십으로 등록한다.
 */
@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** 요청 사용자가 속한 조직 목록 (소프트 삭제 제외, 멤버십 역할 포함) */
  async listForUser(userId: string) {
    const memberships = await this.prisma.client.organizationMembership.findMany({
      where: { userId, organization: { deletedAt: null } },
      include: { organization: true },
      orderBy: { organization: { createdAt: 'asc' } },
    });
    return memberships.map((m) => ({ ...m.organization, role: m.role }));
  }

  /** 조직 생성 — name으로 생성하고 slug를 자동 부여하며, 생성자를 owner로 등록한다 */
  create(dto: CreateOrganizationDto, userId: string) {
    return this.prisma.client.organization.create({
      data: {
        name: dto.name,
        slug: generateSlug(dto.name),
        memberships: { create: { userId, role: 'owner' } },
      },
    });
  }
}

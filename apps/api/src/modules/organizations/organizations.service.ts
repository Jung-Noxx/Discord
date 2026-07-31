import { randomBytes } from 'crypto';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CreateOrganizationDto } from './dto/create-organization.dto';

/**
 * 조직(테넌트) 서비스.
 * Phase 1: 인증 미도입 — 목록은 전체 조직을 반환하고, 생성 시 멤버십을 만들지 않는다.
 * TODO(Phase 2): OAuth 도입 후 목록은 요청 사용자의 멤버십 스코프로 제한하고,
 *                생성 시 생성자를 owner 멤버십으로 등록한다.
 */
@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  /** 조직 목록 (소프트 삭제 제외) */
  list() {
    return this.prisma.client.organization.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
  }

  /** 조직 생성 — name으로 생성하고 slug는 자동 부여한다 */
  create(dto: CreateOrganizationDto) {
    return this.prisma.client.organization.create({
      data: { name: dto.name, slug: this.generateSlug(dto.name) },
    });
  }

  /**
   * slug 생성: 이름을 소문자 slug 형태로 변환하고 충돌 방지용 무작위 접미사를 붙인다.
   * (Phase 2에서 사용자 지정 slug 입력을 받으면 유니크 검증 로직으로 교체)
   */
  private generateSlug(name: string): string {
    const base =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'org';
    return `${base}-${randomBytes(3).toString('hex')}`;
  }
}

import { OrganizationsService } from './organizations.service';
import type { PrismaService } from '../../common/prisma/prisma.service';

/** PrismaService 목 — 필요한 delegate만 흉낸다 */
function createPrismaMock() {
  return {
    client: {
      organizationMembership: {
        findMany: jest.fn(),
      },
      organization: {
        create: jest.fn(),
      },
    },
  } as unknown as PrismaService & {
    client: {
      organizationMembership: { findMany: jest.Mock };
      organization: { create: jest.Mock };
    };
  };
}

describe('OrganizationsService', () => {
  describe('listForUser', () => {
    it('요청 사용자의 멤버십 조직만 역할과 함께 반환한다', async () => {
      const prisma = createPrismaMock();
      prisma.client.organizationMembership.findMany.mockResolvedValue([
        {
          role: 'owner',
          organization: { id: 'org-1', name: '내 조직', slug: 'mine-abc123' },
        },
        {
          role: 'viewer',
          organization: { id: 'org-2', name: '다른 조직', slug: 'other-def456' },
        },
      ]);

      const service = new OrganizationsService(prisma);
      const result = await service.listForUser('user-1');

      // 멤버십 스코프 + 소프트 삭제 제외 조건으로 조회해야 한다
      expect(prisma.client.organizationMembership.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', organization: { deletedAt: null } },
        include: { organization: true },
        orderBy: { organization: { createdAt: 'asc' } },
      });
      expect(result).toEqual([
        { id: 'org-1', name: '내 조직', slug: 'mine-abc123', role: 'owner' },
        { id: 'org-2', name: '다른 조직', slug: 'other-def456', role: 'viewer' },
      ]);
    });

    it('소속 조직이 없으면 빈 배열을 반환한다', async () => {
      const prisma = createPrismaMock();
      prisma.client.organizationMembership.findMany.mockResolvedValue([]);

      const service = new OrganizationsService(prisma);
      expect(await service.listForUser('user-1')).toEqual([]);
    });
  });

  describe('create', () => {
    it('조직을 생성하고 생성자를 owner 멤버십으로 등록한다', async () => {
      const prisma = createPrismaMock();
      prisma.client.organization.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'org-1', ...data }),
      );

      const service = new OrganizationsService(prisma);
      const result = await service.create({ name: 'My Team' }, 'user-1');

      expect(prisma.client.organization.create).toHaveBeenCalledTimes(1);
      const data = prisma.client.organization.create.mock.calls[0][0].data;
      expect(data.name).toBe('My Team');
      // slug는 소문자 slug 형태 + 무작위 접미사
      expect(data.slug).toMatch(/^my-team-[0-9a-f]{6}$/);
      // 생성자 owner 멤버십
      expect(data.memberships).toEqual({ create: { userId: 'user-1', role: 'owner' } });
      expect(result.slug).toBe(data.slug);
    });

    it('slug로 변환할 수 없는 이름은 org 접두사를 사용한다', async () => {
      const prisma = createPrismaMock();
      prisma.client.organization.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'org-2', ...data }),
      );

      const service = new OrganizationsService(prisma);
      await service.create({ name: '한글조직' }, 'user-1');

      const data = prisma.client.organization.create.mock.calls[0][0].data;
      expect(data.slug).toMatch(/^org-[0-9a-f]{6}$/);
    });
  });
});

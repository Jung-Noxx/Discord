import { OrganizationsService } from './organizations.service';
import type { PrismaService } from '../../common/prisma/prisma.service';

/** PrismaService 목 — organization delegate만 흉낸다 */
function createPrismaMock() {
  return {
    client: {
      organization: {
        findMany: jest.fn(),
        create: jest.fn(),
      },
    },
  } as unknown as PrismaService & {
    client: {
      organization: { findMany: jest.Mock; create: jest.Mock };
    };
  };
}

describe('OrganizationsService', () => {
  describe('list', () => {
    it('소프트 삭제되지 않은 조직을 생성일 오름차순으로 조회한다', async () => {
      const prisma = createPrismaMock();
      const organizations = [{ id: 'org-1', name: '테스트 조직', slug: 'test-abc123' }];
      prisma.client.organization.findMany.mockResolvedValue(organizations);

      const service = new OrganizationsService(prisma);
      const result = await service.list();

      expect(prisma.client.organization.findMany).toHaveBeenCalledWith({
        where: { deletedAt: null },
        orderBy: { createdAt: 'asc' },
      });
      expect(result).toEqual(organizations);
    });
  });

  describe('create', () => {
    it('name으로 조직을 생성하고 slug를 자동 부여한다', async () => {
      const prisma = createPrismaMock();
      prisma.client.organization.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'org-1', ...data }),
      );

      const service = new OrganizationsService(prisma);
      const result = await service.create({ name: 'My Team' });

      expect(prisma.client.organization.create).toHaveBeenCalledTimes(1);
      const data = prisma.client.organization.create.mock.calls[0][0].data;
      expect(data.name).toBe('My Team');
      // slug는 소문자 slug 형태 + 무작위 접미사
      expect(data.slug).toMatch(/^my-team-[0-9a-f]{6}$/);
      expect(result.slug).toBe(data.slug);
    });

    it('slug로 변환할 수 없는 이름은 org 접두사를 사용한다', async () => {
      const prisma = createPrismaMock();
      prisma.client.organization.create.mockImplementation(({ data }) =>
        Promise.resolve({ id: 'org-2', ...data }),
      );

      const service = new OrganizationsService(prisma);
      await service.create({ name: '한글조직' });

      const data = prisma.client.organization.create.mock.calls[0][0].data;
      expect(data.slug).toMatch(/^org-[0-9a-f]{6}$/);
    });
  });
});

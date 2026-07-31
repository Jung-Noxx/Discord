import { PrismaClient } from '@prisma/client';

// 개발 환경 hot-reload 시 PrismaClient가 매번 새로 생성되어
// 커넥션이 고갈되는 것을 막기 위한 싱글턴 패턴.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

export { PrismaClient };
export type { Prisma } from '@prisma/client';

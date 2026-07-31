import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { prisma } from '@nullops/database';

/**
 * @nullops/database 의 prisma 싱글턴을 NestJS DI로 래핑한다.
 * 도메인 서비스들은 이 PrismaService를 주입받아 .client 로 DB에 접근한다.
 */
@Injectable()
export class PrismaService implements OnModuleDestroy {
  readonly client = prisma;

  async onModuleDestroy(): Promise<void> {
    // graceful shutdown 시 DB 연결 정리
    await this.client.$disconnect();
  }
}

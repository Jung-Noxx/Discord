import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/** 전역 Prisma 모듈 — 한 번 import되면 어디서든 PrismaService 주입 가능 */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}

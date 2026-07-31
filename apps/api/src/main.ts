import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger, RequestMethod, ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  // 전역 prefix: /api/v1 (헬스 체크 /health 는 prefix 밖에 둔다)
  app.setGlobalPrefix('api/v1', {
    exclude: [{ path: 'health', method: RequestMethod.GET }],
  });

  // 요청 DTO 검증: 선언되지 않은 필드 제거(whitelist), 원시 타입 자동 변환(transform)
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, transform: true }),
  );

  // 오류 응답 형식 통일: { code, message, details, request_id }
  app.useGlobalFilters(new HttpExceptionFilter());

  // SIGTERM/SIGINT 수신 시 Prisma 등 리소스를 정리하고 종료
  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
  logger.log(`API 서버 시작: http://localhost:${port}/api/v1`);
}

void bootstrap();

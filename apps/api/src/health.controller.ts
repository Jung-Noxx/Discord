import { Controller, Get } from '@nestjs/common';

/**
 * 헬스 체크 / 상태 조회.
 * - GET /health          : 로드밸런서용 (global prefix /api/v1 밖)
 * - GET /api/v1/status   : 서비스 상태 (prefix 안)
 */
@Controller()
export class HealthController {
  @Get('health')
  health(): { status: string } {
    return { status: 'ok' };
  }

  @Get('status')
  status(): { status: string; uptime: number; timestamp: string } {
    return {
      status: 'ok',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  }
}

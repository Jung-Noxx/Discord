import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import type { ApiError } from '@nullops/contracts';
import type { RequestWithId } from '../middleware/request-id.middleware';

/**
 * 전역 예외 필터 — 기획서 §14.1 오류 형식 준수.
 * 모든 오류 응답을 { code, message, details, request_id } 형태로 통일한다.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const req = ctx.getRequest<Request>();
    const res = ctx.getResponse<Response>();
    const requestId = (req as RequestWithId).requestId ?? 'unknown';

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code = 'INTERNAL_ERROR';
    let message = '서버 내부 오류가 발생했습니다.';
    let details: Record<string, unknown> | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();

      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null) {
        const b = body as Record<string, unknown>;
        // ValidationPipe 오류는 message가 배열로 오므로 details로 옮긴다
        if (Array.isArray(b['message'])) {
          details = { reasons: b['message'] };
          message = '요청 값이 올바르지 않습니다.';
          code = 'VALIDATION_FAILED';
        } else {
          message = typeof b['message'] === 'string' ? b['message'] : exception.message;
          details = (b['details'] ?? undefined) as Record<string, unknown> | undefined;
        }
        code = typeof b['code'] === 'string' ? b['code'] : code;
      }
      if (code === 'INTERNAL_ERROR') {
        code = this.defaultCodeForStatus(status);
      }
    } else {
      // 알 수 없는 예외는 내부 내용이 새지 않도록 로그만 남긴다
      this.logger.error(
        `처리되지 않은 예외 (request_id=${requestId})`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    const errorBody: ApiError = {
      code,
      message,
      request_id: requestId,
    };
    if (details !== undefined) {
      errorBody.details = details;
    }
    res.status(status).json(errorBody);
  }

  private defaultCodeForStatus(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'BAD_REQUEST';
      case HttpStatus.UNAUTHORIZED:
        return 'UNAUTHORIZED';
      case HttpStatus.FORBIDDEN:
        return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.CONFLICT:
        return 'CONFLICT';
      default:
        return 'INTERNAL_ERROR';
    }
  }
}

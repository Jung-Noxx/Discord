import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

/** request_id가 부여된 Express Request */
export interface RequestWithId extends Request {
  requestId: string;
}

/**
 * 모든 요청에 request_id를 부여한다.
 * 클라이언트가 X-Request-Id 헤더를 본문에 포함해 보낸 경우 그 값을 재사용하고,
 * 없으면 새 UUID를 생성한다. 응답 헤더(X-Request-Id)에도 동일 값을 실어 보낸다.
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const header = req.headers['x-request-id'];
    const requestId =
      typeof header === 'string' && header.length > 0 ? header : randomUUID();

    (req as RequestWithId).requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    next();
  }
}

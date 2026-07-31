import { AppModule } from './app.module';
import { HealthController } from './health.controller';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';

describe('AppModule', () => {
  it('모듈이 정의되어 있다', () => {
    expect(AppModule).toBeDefined();
  });

  it('모든 도메인 모듈을 imports에 등록한다', () => {
    const imports = Reflect.getMetadata('imports', AppModule) as unknown[];
    // PrismaModule + QueueModule + 14개 도메인 모듈
    expect(imports).toHaveLength(16);
  });

  it('HealthController가 등록되어 있다', () => {
    const controllers = Reflect.getMetadata('controllers', AppModule) as unknown[];
    expect(controllers).toContain(HealthController);
  });
});

describe('HealthController', () => {
  it('health()는 ok 상태를 반환한다', () => {
    const controller = new HealthController();
    expect(controller.health()).toEqual({ status: 'ok' });
  });

  it('status()는 ok 상태와 uptime을 반환한다', () => {
    const controller = new HealthController();
    const result = controller.status();
    expect(result.status).toBe('ok');
    expect(result.uptime).toBeGreaterThanOrEqual(0);
  });
});

describe('RequestIdMiddleware', () => {
  const createRes = () => {
    const headers: Record<string, string> = {};
    return {
      headers,
      setHeader(name: string, value: string) {
        headers[name] = value;
      },
    };
  };

  it('X-Request-Id 헤더가 없으면 새 UUID를 생성한다', () => {
    const middleware = new RequestIdMiddleware();
    const req = { headers: {} } as never;
    const res = createRes();
    const next = jest.fn();

    middleware.use(req as never, res as never, next);

    expect(res.headers['X-Request-Id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(next).toHaveBeenCalled();
  });

  it('X-Request-Id 헤더가 있으면 그 값을 재사용한다', () => {
    const middleware = new RequestIdMiddleware();
    const req = { headers: { 'x-request-id': 'req-123' } } as never;
    const res = createRes();
    const next = jest.fn();

    middleware.use(req as never, res as never, next);

    expect(res.headers['X-Request-Id']).toBe('req-123');
    expect((req as { requestId: string }).requestId).toBe('req-123');
  });
});

import { SessionService } from './session.service';

describe('SessionService', () => {
  const ORIGINAL_SECRET = process.env.SESSION_SECRET;
  let service: SessionService;

  beforeEach(() => {
    process.env.SESSION_SECRET = 'test-session-secret';
    service = new SessionService();
  });

  afterEach(() => {
    process.env.SESSION_SECRET = ORIGINAL_SECRET;
    jest.restoreAllMocks();
  });

  it('발급한 토큰을 검증하면 페이로드가 복원된다', () => {
    const token = service.issue('user-1', ['org-1', 'org-2']);
    const payload = service.verify(token);

    expect(payload).not.toBeNull();
    expect(payload?.sub).toBe('user-1');
    expect(payload?.orgIds).toEqual(['org-1', 'org-2']);
  });

  it('토큰은 JWT 형식(header.payload.signature)이다', () => {
    const token = service.issue('user-1', []);
    expect(token.split('.')).toHaveLength(3);
    const header = JSON.parse(
      Buffer.from((token.split('.') as [string, string, string])[0], 'base64url').toString(),
    );
    expect(header).toEqual({ alg: 'HS256', typ: 'JWT' });
  });

  it('만료는 7일 뒤로 설정된다', () => {
    const token = service.issue('user-1', []);
    const payload = service.verify(token);
    expect(payload!.exp - payload!.iat).toBe(7 * 24 * 60 * 60);
  });

  it('서명이 변조되면 검증에 실패한다', () => {
    const token = service.issue('user-1', ['org-1']);
    const [h, p] = token.split('.');
    expect(service.verify(`${h}.${p}.invalidsignature`)).toBeNull();
  });

  it('페이로드가 변조되면 서명 불일치로 실패한다', () => {
    const token = service.issue('user-1', ['org-1']);
    const [h, , s] = token.split('.');
    const forged = Buffer.from(
      JSON.stringify({ sub: 'attacker', orgIds: [], iat: 1, exp: 99999999999 }),
    ).toString('base64url');
    expect(service.verify(`${h}.${forged}.${s}`)).toBeNull();
  });

  it('다른 비밀 키로 서명된 토큰은 실패한다', () => {
    const token = service.issue('user-1', []);
    process.env.SESSION_SECRET = 'another-secret';
    expect(service.verify(token)).toBeNull();
  });

  it('7일이 지나면 만료로 실패한다', () => {
    const token = service.issue('user-1', []);
    const eightDaysLater = Date.now() + 8 * 24 * 60 * 60 * 1000;
    jest.spyOn(Date, 'now').mockReturnValue(eightDaysLater);
    expect(service.verify(token)).toBeNull();
  });

  it('형식이 잘못된 토큰은 실패한다', () => {
    expect(service.verify('not-a-token')).toBeNull();
    expect(service.verify('')).toBeNull();
  });

  it('SESSION_SECRET가 없으면 부팅 시 에러를 던진다', () => {
    delete process.env.SESSION_SECRET;
    expect(() => service.onModuleInit()).toThrow(/SESSION_SECRET 환경 변수가 설정되지 않았습니다/);
  });
});

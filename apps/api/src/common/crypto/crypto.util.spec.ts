import { randomBytes } from 'node:crypto';
import { decrypt, encrypt } from './crypto.util';

describe('crypto.util (AES-256-GCM)', () => {
  const ORIGINAL_KEY = process.env.ENCRYPTION_KEY;

  beforeEach(() => {
    // 테스트용 32바이트 키 (base64)
    process.env.ENCRYPTION_KEY = randomBytes(32).toString('base64');
  });

  afterEach(() => {
    process.env.ENCRYPTION_KEY = ORIGINAL_KEY;
  });

  it('암호화 후 복호화하면 원문이 복원된다', () => {
    const plain = 'discord-access-token-12345';
    expect(decrypt(encrypt(plain))).toBe(plain);
  });

  it('한글 등 유니코드 문자엘도 복원된다', () => {
    const plain = '한국어 토큰 값 테스트 ✓';
    expect(decrypt(encrypt(plain))).toBe(plain);
  });

  it('암호문은 iv:tag:cipher base64 결합 형식이며 매번 달라진다(무작위 IV)', () => {
    const a = encrypt('same-plain');
    const b = encrypt('same-plain');
    expect(a).not.toBe(b);
    const parts = a.split(':');
    expect(parts).toHaveLength(3);
    for (const part of parts) {
      expect(() => Buffer.from(part, 'base64')).not.toThrow();
      expect(part).toMatch(/^[A-Za-z0-9+/=]+$/);
    }
  });

  it('키가 없으면 한국어 에러를 던진다', () => {
    delete process.env.ENCRYPTION_KEY;
    expect(() => encrypt('x')).toThrow(/ENCRYPTION_KEY 환경 변수가 설정되지 않았습니다/);
  });

  it('키 길이가 32바이트가 아니면 한국어 에러를 던진다', () => {
    process.env.ENCRYPTION_KEY = Buffer.from('short-key').toString('base64');
    expect(() => encrypt('x')).toThrow(/32바이트여야 합니다/);
  });

  it('다른 키로는 복호화할 수 없다', () => {
    const cipher = encrypt('secret');
    process.env.ENCRYPTION_KEY = randomBytes(32).toString('base64');
    expect(() => decrypt(cipher)).toThrow();
  });

  it('암호문이 변조되면 복호화에 실패한다', () => {
    const cipher = encrypt('secret');
    const [iv, tag, body] = cipher.split(':') as [string, string, string];
    // 본문 첫 글자를 바꿔 변조
    const tampered = `${iv}:${tag}:${body[0] === 'A' ? 'B' : 'A'}${body.slice(1)}`;
    expect(() => decrypt(tampered)).toThrow();
  });

  it('형식이 잘못된 암호문은 에러를 던진다', () => {
    expect(() => decrypt('not-a-ciphertext')).toThrow(/암호문 형식이 올바르지 않습니다/);
  });
});

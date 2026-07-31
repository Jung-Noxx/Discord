import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

/**
 * AES-256-GCM 애플리케이션 레벨 암호화 유틸.
 * 용도: Discord Access/Refresh Token 등 저장이 필요한 비밀값의 암호화 (기획서 §15).
 * 형식: `iv:tag:cipher` — 각 구간은 base64로 인코딩된 문자열이다.
 * 키: ENCRYPTION_KEY 환경 변수 (32바이트를 base64 인코딩한 값, `openssl rand -base64 32`).
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // GCM 권장 IV 길이 (96비트)
const KEY_LENGTH = 32; // AES-256

/** ENCRYPTION_KEY를 읽어 32바이트 키 Buffer로 반환한다 */
function getEncryptionKey(): Buffer {
  const raw = process.env.ENCRYPTION_KEY;
  if (!raw) {
    throw new Error(
      'ENCRYPTION_KEY 환경 변수가 설정되지 않았습니다. 32바이트 키를 base64로 인코딩해 설정해 주세요 (예: openssl rand -base64 32).',
    );
  }
  const key = Buffer.from(raw, 'base64');
  if (key.length !== KEY_LENGTH) {
    throw new Error(
      `ENCRYPTION_KEY가 올바르지 않습니다. base64 디코딩 결과가 32바이트여야 합니다 (현재 ${key.length}바이트).`,
    );
  }
  return key;
}

/** 평문을 AES-256-GCM으로 암호화해 `iv:tag:cipher`(base64) 문자열로 반환한다 */
export function encrypt(plain: string): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

/** encrypt()로 만든 `iv:tag:cipher` 문자열을 복호화한다. 변조 시 예외를 던진다 */
export function decrypt(payload: string): string {
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('암호문 형식이 올바르지 않습니다. iv:tag:cipher 형태여야 합니다.');
  }
  const [ivB64, tagB64, cipherB64] = parts as [string, string, string];
  const decipher = createDecipheriv(ALGORITHM, getEncryptionKey(), Buffer.from(ivB64, 'base64'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(cipherB64, 'base64')), decipher.final()]).toString(
    'utf8',
  );
}

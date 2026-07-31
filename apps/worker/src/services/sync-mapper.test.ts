/**
 * sync-mapper 단위 테스트 — Discord REST 응답 → DB upsert 입력 변환 검증.
 * 실행: pnpm test (tsx --test)
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { RawChannel, RawRole } from '../discord/types.js';
import {
  mapChannel,
  mapMember,
  mapPermissionOverwrites,
  mapRole,
  snowflakeToDate,
  type MapContext,
} from './sync-mapper.js';

const ctx: MapContext = {
  installationId: 'install-uuid',
  organizationId: 'org-uuid',
  guildId: '123456789012345678',
  source: 'rest_sync',
  seenAt: new Date('2026-07-31T00:00:00.000Z'),
};

describe('mapRole', () => {
  it('권한 비트필드를 문자열로 유지하고 유니크 키를 조직+길드+discordId로 만든다', () => {
    const raw: RawRole = {
      id: '234567890123456789',
      name: '운영진',
      // 2^53을 넘는 큰 비트필드도 문자열 그대로 보존해야 한다 (NFR-002)
      permissions: '18014398509481984',
      position: 3,
      color: 16711680,
      managed: false,
      mentionable: true,
    };
    const mapped = mapRole(raw, ctx);
    assert.deepEqual(mapped.where, {
      organizationId_guildId_discordId: {
        organizationId: 'org-uuid',
        guildId: '123456789012345678',
        discordId: '234567890123456789',
      },
    });
    assert.equal(mapped.create.permissions, '18014398509481984');
    assert.equal(mapped.create.installationId, 'install-uuid');
    assert.equal(mapped.create.source, 'rest_sync');
    assert.equal(mapped.create.lastSeenAt, ctx.seenAt);
    assert.equal(typeof mapped.create.permissions, 'string');
  });
});

describe('mapChannel + mapPermissionOverwrites', () => {
  it('오버라이트 type 0/1을 role/member 문자열로 변환하고 allow/deny를 문자열로 유지한다', () => {
    const raw: RawChannel = {
      id: '345678901234567890',
      type: 0,
      parent_id: '456789012345678901',
      name: '일반',
      position: 1,
      topic: null,
      flags: 0,
      permission_overwrites: [
        { id: '234567890123456789', type: 0, allow: '1024', deny: '0' },
        { id: '567890123456789012', type: 1, allow: '0', deny: '2048' },
      ],
    };
    const mapped = mapChannel(raw, ctx);
    assert.equal(mapped.create.parentDiscordId, '456789012345678901');

    const overwrites = mapPermissionOverwrites(raw.id, raw.permission_overwrites, ctx);
    assert.equal(overwrites.length, 2);
    assert.equal(overwrites[0]?.targetType, 'role');
    assert.equal(overwrites[1]?.targetType, 'member');
    assert.equal(overwrites[0]?.allow, '1024');
    assert.equal(overwrites[1]?.deny, '2048');
    assert.equal(overwrites[0]?.channelDiscordId, raw.id);
  });

  it('이름 없는 채널은 빈 문자열로 방어한다', () => {
    const mapped = mapChannel({ id: '1', type: 2, name: null, position: 0 }, ctx);
    assert.equal(mapped.create.name, '');
  });
});

describe('mapMember', () => {
  it('user가 없는 부분 페이로드는 null을 반환한다', () => {
    assert.equal(mapMember({ roles: [] }, ctx), null);
  });
});

describe('snowflakeToDate', () => {
  it('Snowflake에서 발생 시각을 정밀도 손실 없이 추출한다', () => {
    // Discord 공식 문서 예시: 175928847299117063 → 2022-10-01T00:00:00.000Z 근사
    // 검증: (id >> 22) + 1420070400000
    const id = '175928847299117063';
    const expected = Number((BigInt(id) >> 22n) + 1420070400000n);
    assert.equal(snowflakeToDate(id).getTime(), expected);
  });
});

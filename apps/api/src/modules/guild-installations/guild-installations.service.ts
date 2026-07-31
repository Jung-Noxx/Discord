import { Injectable, ServiceUnavailableException } from '@nestjs/common';

/**
 * Phase 1 수집에 필요한 최소 권한 비트 (기획서 D-006: Administrator 비요구, 기능별 최소 권한)
 * - View Channel (1 << 10 = 1024): 길드의 채널·역할 구조를 읽기 위한 기본 권한
 * - View Audit Log (1 << 7 = 128): 감사 로그 수집 기능용
 *
 * (참고) Read Message History (1 << 16 = 65536)는 향후 메시지 메타데이터 수집 시
 * 필요하지만, Phase 1 범위 밖이므로 기본 설치 URL에는 포함하지 않는다.
 */
const PERMISSION_VIEW_CHANNEL = 1 << 10; // 1024
const PERMISSION_VIEW_AUDIT_LOG = 1 << 7; // 128
const INSTALL_PERMISSIONS = PERMISSION_VIEW_CHANNEL | PERMISSION_VIEW_AUDIT_LOG; // 1152

/** 설치 시 요청하는 OAuth2 스코프 */
const INSTALL_SCOPES = ['bot', 'applications.commands'] as const;

/** 설치 URL 응답 형태 */
export interface InstallUrlResponse {
  url: string;
  permissions: number;
  scopes: string[];
}

@Injectable()
export class GuildInstallationsService {
  /**
   * Discord 봇 설치(OAuth2 Authorize) URL을 생성한다.
   * DISCORD_CLIENT_ID가 설정되지 않은 환경에서는 503을 던진다.
   */
  buildInstallUrl(): InstallUrlResponse {
    const clientId = process.env.DISCORD_CLIENT_ID;
    if (!clientId) {
      throw new ServiceUnavailableException({
        code: 'DISCORD_NOT_CONFIGURED',
        message:
          'Discord 애플리케이션 연동이 설정되지 않았습니다. (DISCORD_CLIENT_ID 누락) 관리자에게 문의하세요.',
      });
    }

    const params = new URLSearchParams({
      client_id: clientId,
      scope: INSTALL_SCOPES.join(' '),
      permissions: String(INSTALL_PERMISSIONS),
    });
    return {
      url: `https://discord.com/oauth2/authorize?${params.toString()}`,
      permissions: INSTALL_PERMISSIONS,
      scopes: [...INSTALL_SCOPES],
    };
  }
}

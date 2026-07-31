import { Module } from '@nestjs/common';

/**
 * 알림(Notifications) 모듈.
 * 책임: 알림 규칙·채널(웹후크, DM 등) 설정, 리스크/변경 이벤트 알림 발송 이력 관리.
 * Phase 0: 셸만 존재, 라우트 없음.
 */
@Module({})
export class NotificationsModule {}

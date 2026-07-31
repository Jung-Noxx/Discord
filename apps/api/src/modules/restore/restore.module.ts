import { Module } from '@nestjs/common';

/**
 * 복원(Restore) 모듈.
 * 책임: 스냅샷 기반 복원 Job 생성·실행·진행 상태 조회, 복원 결과와 Discord 반영 결과 매핑.
 * Phase 0: 셸만 존재, 라우트 없음.
 */
@Module({})
export class RestoreModule {}

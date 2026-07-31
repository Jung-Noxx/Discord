import { Module } from '@nestjs/common';

/**
 * 데이터 거버넌스(Data Governance) 모듈.
 * 책임: 데이터 보존 정책, 테넌트 데이터 삭제(파기) Job, 감사 로그 엑스포트.
 * Phase 0: 셸만 존재, 라우트 없음.
 */
@Module({})
export class DataGovernanceModule {}

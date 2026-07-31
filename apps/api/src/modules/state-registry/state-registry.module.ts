import { Module } from '@nestjs/common';
import { StateRegistryController } from './state-registry.controller';
import { StateRegistryService } from './state-registry.service';

/**
 * 상태 레지스트리(State Registry) 모듈.
 * 책임: 현재 Guild/Role/Channel/Member의 최신 상태 조회.
 */
@Module({
  controllers: [StateRegistryController],
  providers: [StateRegistryService],
})
export class StateRegistryModule {}

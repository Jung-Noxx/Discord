import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { HealthController } from './health.controller';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { PrismaModule } from './common/prisma/prisma.module';
import { QueueModule } from './common/queue/queue.module';
import { IdentityModule } from './modules/identity/identity.module';
import { OrganizationsModule } from './modules/organizations/organizations.module';
import { GuildInstallationsModule } from './modules/guild-installations/guild-installations.module';
import { CollectorModule } from './modules/collector/collector.module';
import { StateRegistryModule } from './modules/state-registry/state-registry.module';
import { ChangeTrackingModule } from './modules/change-tracking/change-tracking.module';
import { PermissionEngineModule } from './modules/permission-engine/permission-engine.module';
import { RiskEngineModule } from './modules/risk-engine/risk-engine.module';
import { SnapshotsModule } from './modules/snapshots/snapshots.module';
import { RestoreModule } from './modules/restore/restore.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { BillingModule } from './modules/billing/billing.module';
import { DataGovernanceModule } from './modules/data-governance/data-governance.module';

@Module({
  imports: [
    PrismaModule,
    QueueModule,
    IdentityModule,
    OrganizationsModule,
    GuildInstallationsModule,
    CollectorModule,
    StateRegistryModule,
    ChangeTrackingModule,
    PermissionEngineModule,
    RiskEngineModule,
    SnapshotsModule,
    RestoreModule,
    DashboardModule,
    NotificationsModule,
    BillingModule,
    DataGovernanceModule,
  ],
  controllers: [HealthController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    // 모든 요청에 request_id 부여 (X-Request-Id 헤더가 있으면 재사용)
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}

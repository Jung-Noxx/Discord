/**
 * NullOps 이벤트 이름 상수.
 * 이벤트 이름은 문자열 리터럴을 직접 쓰지 말고 이 상수를 사용한다.
 */
export const EVENT_NAMES = {
  // Discord 길드
  DiscordGuildSynced: 'discord.guild.synced',
  DiscordGuildUpdated: 'discord.guild.updated',
  // 설치 라이프사이클 (남부 확장 — 부록 B 외 추가분)
  DiscordGuildInstalled: 'discord.guild.installed',
  DiscordGuildUninstalled: 'discord.guild.uninstalled',
  // Discord 역할
  DiscordRoleCreated: 'discord.role.created',
  DiscordRoleUpdated: 'discord.role.updated',
  DiscordRoleDeleted: 'discord.role.deleted',
  // Discord 채널
  DiscordChannelCreated: 'discord.channel.created',
  DiscordChannelUpdated: 'discord.channel.updated',
  DiscordChannelDeleted: 'discord.channel.deleted',
  // Discord 멤버
  DiscordMemberJoined: 'discord.member.joined',
  DiscordMemberUpdated: 'discord.member.updated',
  DiscordMemberLeft: 'discord.member.left',
  // Discord 감사 로그 / 메시지
  DiscordAuditReceived: 'discord.audit.received',
  DiscordMessageMetadataCreated: 'discord.message.metadata.created',
  DiscordMessageUpdated: 'discord.message.updated',
  DiscordMessageDeleted: 'discord.message.deleted',
  // 수집기(Collector)
  CollectorSyncRequested: 'collector.sync.requested',
  CollectorSyncCompleted: 'collector.sync.completed',
  CollectorSyncFailed: 'collector.sync.failed',
  // 상태 변경
  StateEntityChanged: 'state.entity.changed',
  // 리스크 탐지
  RiskFindingCreated: 'risk.finding.created',
  RiskFindingResolved: 'risk.finding.resolved',
  // 스냅샷
  SnapshotCreated: 'snapshot.created',
  SnapshotExpired: 'snapshot.expired',
  // 복원
  RestorePlanCreated: 'restore.plan.created',
  RestoreJobStarted: 'restore.job.started',
  RestoreStepCompleted: 'restore.step.completed',
  RestoreJobFailed: 'restore.job.failed',
  RestoreJobCompleted: 'restore.job.completed',
  // 데이터 삭제
  DataDeletionRequested: 'data.deletion.requested',
  DataDeletionCompleted: 'data.deletion.completed',
  // 자동화
  AutomationTriggerEmitted: 'automation.trigger.emitted',
} as const;

/** 이벤트 이름 값의 유니온 타입 */
export type EventName = (typeof EVENT_NAMES)[keyof typeof EVENT_NAMES];

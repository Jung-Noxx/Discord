# AGENTS.md — NullOps

> 이 파일은 이 저장소에서 작업하는 모든 에이전트/개발자가 따라야 할 규칙이다.
> 상위 기준 문서는 `TeamNull_NullOps_통합_제품_기술_기획서_v1.0.docx`(기준선 v1.0, 2026-08-01)다.

## 제품 한 줄

Discord 기반 커뮤니티 운영·권한·감사·백업 SaaS. 웹이 제품의 본체이고 Discord App/봇은 수집·실행 에이전트다.

## 언어 규칙

- 문서·주석·커밋 메시지·대화: **한국어**
- 코드 식별자(변수/함수/타입/파일명): **영어**
- 제품 UI: **한국어(ko) 기본 + 영어(en) 필수 지원** — `apps/web`은 next-intl을 사용하며 모든 UI 문자열을 `messages/ko.json`, `messages/en.json`에 둘 다 추가해야 한다. 문자열 하드코딩 금지.
- 봇 응답: `interaction.locale` 기반 ko/en 분기 (`apps/discord-agent/src/commands/i18n.ts`)

## 저장소 구조

- `apps/web` — Next.js 15 + React 19 + Tailwind v4 + next-intl (포트 3000)
- `apps/api` — NestJS 10, Base URL `/api/v1` (포트 4000), CommonJS
- `apps/discord-agent` — discord.js v14 Gateway + Slash Command, ESM
- `apps/worker` — BullMQ 워커, ESM
- `packages/contracts` — Event Envelope, 이벤트명, API 공통 타입 (스키마 단일 소스)
- `packages/database` — Prisma 스키마 + 클라이언트 싱글턴
- `infra/` — compose(개발용 인프라), docker(운영 Dockerfile), nginx
- `docs/` — ADR, 운영 문서

## 명령어

- 루트: `pnpm dev` / `pnpm build` / `pnpm lint` / `pnpm typecheck` / `pnpm test` (turbo)
- DB: `pnpm db:generate` / `pnpm db:migrate`
- 개발 인프라: `docker compose -f infra/compose/docker-compose.yml up -d` (postgres, redis, minio)

## 불변 규칙 (기획서에서 유래, 위반 금지)

- **Discord Snowflake는 절대 number로 변환하지 않는다** — 문자열(`DiscordSnowflake` 브랜드 타입) 사용 (NFR-002)
- **메시지 본문 기본 비수집** — MessageContent Intent를 켜지 않는다 (D-004)
- **DM·음성 오디오는 영구 비수집** (D-005)
- **복구는 기본 비파괴 모드** (D-009)
- **Administrator 권한을 요구하지 않는다** — 기능별 최소 권한 (D-006)
- 모든 멀티테넌트 쿼리는 `organization_id` + `guild_id` 격리 (NFR-003)
- 모든 Discord 이벤트는 표준 Event Envelope(`@nullops/contracts`)로 감싼다
- Gateway 프로세스는 무거운 DB 작업을 직접 하지 않는다 (수신/처리 분리)
- 시간은 전부 UTC 저장, UI에서 사용자 시간대로 변환 (NFR-001)
- 토큰·Secret·메시지 본문은 로그 금지 (NFR-007)
- 쓰기 작업은 멱등성(Idempotency-Key)을 지원한다 (FR-034)
- API 오류 형식: `{ code, message, details, request_id }`

## 코드 스타일

- TypeScript strict (`tsconfig.base.json` 상속), Prettier(printWidth 100, singleQuote)
- apps/api는 CommonJS(NestJS 관용), 나머지 앱/패키지는 ESM(NodeNext, `.js` 확장자 import)
- 새 패키지/앱 추가 시 `package.json` name은 `@nullops/*`, turbo task(build/lint/typecheck/test) 유지

## DB 마이그레이션

- Expand-Migrate-Contract 원칙 (기획서 18.4)
- 컬럼 삭제·이름 변경은 최소 두 번의 배포로 나눈다
- `prisma migrate dev`로 생성, 스냅샷 `schema_version` 호환 유지

## Definition of Done (기획서 25.1 요약)

- 권한·테넌트·개인정보 영향 검토
- 정상/권한 부족/Rate Limit/부분 실패/재시도 케이스 고려
- 로그·메트릭 포함, UI에 오류 원인과 해결 방법 표시
- API/이벤트 스키마 버전 관리

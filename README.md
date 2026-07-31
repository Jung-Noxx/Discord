# NullOps

Discord 커뮤니티 운영·권한·감사·백업을 위한 올인원 SaaS.

## 저장소 구조

```
apps/
  web/            Web 대시보드 (Next.js, :3000)
  api/            REST API (NestJS, :4000)
  discord-agent/  Discord 봇 (discord.js)
  worker/         백그라운드 워커 (BullMQ — 스냅샷/복구/납품)
packages/
  contracts/      서비스 간 공유 타입·계약
  database/       Prisma 스키마 및 클라이언트
infra/
  compose/        개발용 인프라 Docker Compose (postgres/redis/minio)
  docker/         운영용 Dockerfile (web/api/discord-agent/worker)
  nginx/          리버스 프록시 설정 (app/api.teamnull.com)
docs/
  adr/            아키텍처 결정 기록
  operations/     운영 문서
```

## 시작하기

필수: **Node.js 22+**, **pnpm 11**, **Docker**

```bash5
corepack enable
pnpm install
cp .env.example .env   # 값 채우기
docker compose -f infra/compose/docker-compose.yml up -d
pnpm db:generate && pnpm db:migrate
pnpm dev
```

자세한 내용은 [docs/operations/local-development.md](docs/operations/local-development.md) 참고.

## 주요 명령어

| 명령어 | 설명 |
| --- | --- |
| `pnpm dev` | 전체 앱 개발 서버 실행 (Turborepo) |
| `pnpm build` | 전체 빌드 |
| `pnpm lint` | 전체 린트 |
| `pnpm typecheck` | 전체 타입 검사 |
| `pnpm test` | 전체 테스트 |
| `pnpm db:generate` | Prisma Client 생성 |
| `pnpm db:migrate` | DB 마이그레이션 적용 |
| `pnpm format` | Prettier 포맷팅 |

## 기획 문서

- 제품·기술 기획서: `TeamNull_NullOps_통합_제품_기술_기획서_v1.0.pdf` (동일 docx 포함)
- 아키텍처 결정 기록: `docs/adr/`

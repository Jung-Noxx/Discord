# 로컬 개발 환경 시작하기

## 사전 요구사항

- Node.js 22 이상
- pnpm 11 (`corepack enable` 후 자동 고정)
- Docker (인프라 컨테이너용)

## 1. 의존성 설치

```bash
corepack enable
pnpm install
```

## 2. 환경변수 설정

```bash
cp .env.example .env
# .env를 열어 Discord 토큰 등 값을 채운다
```

## 3. 인프라 기동 (PostgreSQL, Redis, MinIO)

```bash
docker compose -f infra/compose/docker-compose.yml up -d
```

- PostgreSQL: `localhost:5432` (DB `nullops`)
- Redis: `localhost:6379`
- MinIO: API `localhost:9000`, 콘솔 `http://localhost:9001`
- 최초 기동 시 `minio-init`이 `nullops-snapshots`, `nullops-exports` 버킷을 자동 생성한다.

중지/정리:

```bash
docker compose -f infra/compose/docker-compose.yml down        # 중지
docker compose -f infra/compose/docker-compose.yml down -v     # 데이터 볼륨까지 삭제
```

## 4. DB 마이그레이션

```bash
pnpm db:generate   # Prisma Client 생성
pnpm db:migrate    # 마이그레이션 적용
```

## 5. 앱 실행

전체를 한 번에(Turborepo):

```bash
pnpm dev
```

개별 실행:

```bash
pnpm --filter @nullops/web run dev            # Web (Next.js) — http://localhost:3000
pnpm --filter @nullops/api run dev            # API (NestJS) — http://localhost:4000
pnpm --filter @nullops/discord-agent run dev  # Discord 봇
pnpm --filter @nullops/worker run dev         # 워커 (BullMQ)
```

## 자주 겪는 문제

- **DB 연결 실패**: compose의 postgres가 healthy인지 확인 (`docker compose -f infra/compose/docker-compose.yml ps`).
- **포트 충돌**: 3000/4000/5432/6379/9000/9001 포트가 이미 사용 중이면 해당 프로세스를 종료하거나 포트를 변경한다.
- **환경변수 미적용**: `.env` 수정 후 dev 서버를 재시작한다.

# Discord 실연동 E2E 설정 가이드

이 문서는 NullOps를 실제 Discord 서버에 연결해 E2E(수집 → DB 적재 → API 확인)를 검증하는 절차를 설명한다.

사전 조건: Node.js 22+, pnpm, Docker Desktop, Git Bash(Windows).

---

## 1. Discord 개발자 포털에서 Application 생성

1. https://discord.com/developers/applications 접속 → **New Application**.
2. 이름은 용도가 드러나게 짓는다 (예: `NullOps Dev`).
3. **원칙: 개발/로컬용 Application은 Staging·운영용과 반드시 분리한다** (기획서 부록 D — 환경별 Discord App 분리). 토큰·Client ID가 환경 간에 섞이면 테스트 트래픽이 운영 테넌트 데이터에 닿을 수 있다.

## 2. Bot 생성 및 토큰 발급

1. 좌측 **Bot** 탭 → 토큰 **Reset Token**으로 발급 → 이 값이 `DISCORD_BOT_TOKEN`이다. 토큰은 한 번만 표시되므로 바로 복사한다.
2. **Public Bot 스위치는 OFF 권장** — 개발 단계에서 외부 서버에 봇이 설치될 이유가 없다.
3. 토큰은 비밀 값이다. `.env`에만 두고 커밋하지 않는다 (로그 출력 금지, NFR-007).

## 3. Privileged Intents 설정

**Bot** 탭의 Privileged Gateway Intents:

- **SERVER MEMBERS INTENT: ON** — 멤버 목록 수집에 필요하다.
- **MESSAGE CONTENT INTENT: 켜지 않는다** — NullOps는 메시지 본문을 기본 비수집한다(기획서 D-004). Intent를 켜는 것 자체가 정책 위반이므로 OFF 유지.
- PRESENCE INTENT도 켜지 않는다.

## 4. OAuth2 Redirect 등록

**OAuth2** 탭 → **Redirects**에 다음을 등록:

```
http://localhost:4000/api/v1/auth/discord/callback
```

`.env`의 `DISCORD_REDIRECT_URI`와 문자 하나까지 동일해야 한다.

또한 **General Information** 탭에서 `DISCORD_CLIENT_ID`(Application ID), **OAuth2** 탭에서 `DISCORD_CLIENT_SECRET`을 복사해 둔다.

## 5. .env 작성

자동 설정 스크립트가 `.env` 복사와 시크릿 생성을 해 준다:

```bash
pnpm setup:dev        # = bash scripts/dev-setup.sh
```

이 스크립트는 `.env` 생성, ENCRYPTION_KEY/SESSION_SECRET 자동 생성, 인프라 기동, `pnpm install`, Prisma 마이그레이션까지 수행한다. 완료 후 `.env`를 열어 Discord 값 3개(`DISCORD_BOT_TOKEN`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`)를 직접 채운다.

## 6. 테스트 길드(서버) 생성

기획서 §20.2의 테스트 픽스처 요구사항에 맞춰 전용 테스트 서버를 만든다:

- **역할 30개 이상** — 관리자 역할, 봇 역할, 통합(integration) 역할을 포함한다.
- **채널 구조** — 카테고리 아래 텍스트/음성/포럼 채널과 스레드를 만든다.
- **권한 overwrite** — @everyone overwrite, 역할 overwrite, 멤버 overwrite가 같은 채널에서 충돌하도록 구성한다 (권한 계산 로직 검증용).
- **Audit Log 생성** — 역할·채널을 몇 번 생성/수정/삭제해 Audit Log 엔트리가 쌓이게 한다.

## 7. 봇 초대

API가 발급하는 설치 URL을 사용한다:

```bash
curl http://localhost:4000/api/v1/guild-installations/install-url
```

응답의 `url`을 브라우저에서 열고 테스트 서버를 선택해 승인한다. 요청 권한은 **1152 = View Channel(1024) + View Audit Log(128)** — 기획서 D-006의 최소 권한 원칙에 따라 Administrator를 요구하지 않는다. 응답의 `permissions`, `scopes` 필드로 확인할 수 있다.

## 8. 앱 기동 순서

인프라 → API → 워커 → discord-agent → 웹 순서로, 각각 별도 터미널에서 실행한다:

```bash
# 0. 인프라 (setup:dev를 이미 돌렸다면 생략 가능)
docker compose -f infra/compose/docker-compose.yml up -d

# 1. API (포트 4000)
pnpm --filter @nullops/api dev

# 2. 워커 (sync 큐 잡 처리 — 수집의 실체)
pnpm --filter @nullops/worker dev

# 3. Discord Gateway 에이전트 (실시간 이벤트 수신, 설치 시 sync 잡 적재)
pnpm --filter @nullops/discord-agent dev

# 4. 웹 (포트 3000)
pnpm --filter @nullops/web dev
```

워커와 discord-agent가 떠 있어야 수집이 진행된다. API만 띄우고 sync를 호출하면 잡만 쌓이고 처리되지 않는다.

## 9. 스모크 테스트 실행

```bash
pnpm e2e:smoke -- <GUILD_ID>     # = bash scripts/e2e-smoke.sh <GUILD_ID>
```

`GUILD_ID`는 Discord 클라이언트에서 개발자 모드를 켠 뒤 서버 우클릭 → **서버 ID 복사**로 얻는다. 스크립트는 헬스 체크 → 설치 URL 확인 → 수동 sync 요청 → 30초 폴닝으로 역할/채널 수집 확인 → collector-status 조회 후 PASS/FAIL을 요약한다.

## 10. 확인 포인트

- **현재 웹 대시보드는 목업 데이터를 표시한다.** 실제 수집 결과는 API 응답으로 확인한다:
  - `GET http://localhost:4000/api/v1/guilds` — 설치된 서버 목록
  - `GET http://localhost:4000/api/v1/guilds/<GUILD_ID>` — 개요 (`counts.roles / channels / members`)
  - `GET http://localhost:4000/api/v1/guilds/<GUILD_ID>/roles` / `/channels` / `/members`
- 수집된 역할·채널 수가 테스트 서버의 실제 구성과 일치하는지 비교한다.
- 대시보드와 실제 API의 연동은 후속 작업이다.

## 11. 트러블슈팅

| 증상 | 원인 | 해결 |
| --- | --- | --- |
| Discord API 403 / `Missing Access` | 봇에 View Channel·View Audit Log 권한 부족, 또는 봇 역할이 대상 채널/역할보다 아래 | 설치 URL의 permissions=1152로 초대했는지 확인. 서버 설정에서 봇 역할 순위를 올린다 |
| `Privileged intent provided is not enabled` 오류로 Gateway 접속 실패 | 개발자 포털에서 SERVER MEMBERS INTENT가 꺼져 있음 | Bot 탭에서 SERVER MEMBERS INTENT를 ON으로. MESSAGE CONTENT는 켜지 않는다(D-004) |
| 429 / `rate limited` 반복, 수집 지연 | Discord REST Rate Limit — 역할·멤버가 많은 서버에서 동기화 반복 시 발생 | 워커가 백오프로 재시도하므로 잠시 기다린다. sync 요청을 연속으로 호출하지 않는다 |
| 워커/API 로그에 `ECONNREFUSED 6379` | Redis 미기동 | `docker compose -f infra/compose/docker-compose.yml up -d`로 인프라 기동 후 재시작 |
| API 503 `DISCORD_NOT_CONFIGURED` (install-url 호출 시) | `.env`에 DISCORD_CLIENT_ID 미설정 | `.env`를 채우고 API를 재시작한다 |
| `pnpm db:migrate` 실패 / DB 접속 오류 | Postgres 미기동 또는 DATABASE_URL 불일치 | infra/compose 기동 상태 확인. 비밀번호는 compose의 `POSTGRES_PASSWORD`와 일치해야 한다 |

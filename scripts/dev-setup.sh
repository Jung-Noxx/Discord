#!/usr/bin/env bash
# dev-setup.sh — NullOps 로컬 개발 환경 초기 설정 스크립트
# Git Bash(Windows) 기준. 루트 디렉터리에서 실행: bash scripts/dev-setup.sh
set -euo pipefail

# 스크립트 위치 기준으로 저장소 루트로 이동
cd "$(dirname "$0")/.."

echo "==> [1/6] .env 파일 준비"
if [ ! -f .env ]; then
  cp .env.example .env
  echo "    .env.example을 .env로 복사했습니다."

  # ENCRYPTION_KEY / SESSION_SECRET 자동 생성·치환
  if command -v openssl >/dev/null 2>&1; then
    ENCRYPTION_KEY="$(openssl rand -base64 32)"
    SESSION_SECRET="$(openssl rand -hex 32)"
    # Git Bash의 sed는 -i를 지원하므로 직접 치환 (값에 & 나 / 가 포함될 수 있어 구분자로 | 사용)
    sed -i "s|^ENCRYPTION_KEY=\"\"|ENCRYPTION_KEY=\"${ENCRYPTION_KEY}\"|" .env
    sed -i "s|^SESSION_SECRET=\"\"|SESSION_SECRET=\"${SESSION_SECRET}\"|" .env
    echo "    ENCRYPTION_KEY / SESSION_SECRET을 자동 생성해 .env에 채웠습니다."
  else
    echo "    [경고] openssl을 찾을 수 없습니다. .env의 ENCRYPTION_KEY / SESSION_SECRET을 직접 채우세요."
  fi
  echo "    [안내] DISCORD_BOT_TOKEN / DISCORD_CLIENT_ID / DISCORD_CLIENT_SECRET은 직접 채워야 합니다."
else
  echo "    .env가 이미 존재합니다. 건드리지 않습니다."
fi

echo "==> [2/6] 개발 인프라 기동 (postgres, redis, minio)"
docker compose -f infra/compose/docker-compose.yml up -d

echo "==> [3/6] Postgres healthy 대기"
for i in $(seq 1 30); do
  STATUS="$(docker inspect --format='{{.State.Health.Status}}' nullops-dev-postgres-1 2>/dev/null || echo unknown)"
  if [ "$STATUS" = "healthy" ]; then
    echo "    Postgres가 healthy 상태입니다."
    break
  fi
  if [ "$i" -eq 30 ]; then
    echo "    [오류] Postgres가 30초 내에 healthy가 되지 않았습니다. 'docker compose -f infra/compose/docker-compose.yml logs postgres'를 확인하세요."
    exit 1
  fi
  echo "    대기 중... ($i/30, 상태: $STATUS)"
  sleep 1
done

echo "==> [4/6] 의존성 설치 (pnpm install)"
pnpm install

echo "==> [5/6] Prisma 클라이언트 생성 및 마이그레이션"
pnpm db:generate
pnpm --filter @nullops/database exec prisma migrate dev --name init

echo "==> [6/6] 완료"
echo ""
echo "설정이 끝났습니다. 다음 순서로 앱을 기동하세요:"
echo "  pnpm --filter @nullops/api dev            # API (포트 4000)"
echo "  pnpm --filter @nullops/worker dev         # 워커 (수집 잡)"
echo "  pnpm --filter @nullops/discord-agent dev  # Discord Gateway 에이전트"
echo "  pnpm --filter @nullops/web dev            # 웹 (포트 3000)"
echo ""
echo "실연동 스모크 테스트: bash scripts/e2e-smoke.sh <GUILD_ID>"
echo "자세한 절차: docs/operations/discord-e2e-setup.md"

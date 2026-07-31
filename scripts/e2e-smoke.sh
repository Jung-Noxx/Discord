#!/usr/bin/env bash
# e2e-smoke.sh — Discord 실연동 E2E 스모크 테스트
# 사전 조건: API(4000)·워커·discord-agent가 기동 중이고, 봇이 테스트 서버에 설치되어 있어야 한다.
# 사용법: bash scripts/e2e-smoke.sh <GUILD_ID>
set -euo pipefail

API_BASE="${API_BASE:-http://localhost:4000}"
GUILD_ID="${1:-}"

PASS_COUNT=0
FAIL_COUNT=0

pass() { echo "  [PASS] $1"; PASS_COUNT=$((PASS_COUNT + 1)); }
fail() { echo "  [FAIL] $1"; FAIL_COUNT=$((FAIL_COUNT + 1)); }

# JSON에서 필드 값을 뽑는 헬퍼 (표준 입력으로 JSON을 받는다)
json_get() {
  python -c "import sys, json; d = json.load(sys.stdin); print($1)" 2>/dev/null || echo ""
}

if [ -z "$GUILD_ID" ]; then
  echo "사용법: bash scripts/e2e-smoke.sh <GUILD_ID>"
  echo "  GUILD_ID: 봇을 설치한 테스트 서버의 ID (Discord 개발자 모드에서 서버 우클릭 → 서버 ID 복사)"
  exit 1
fi

echo "==> [1/5] API 헬스 체크 ($API_BASE/health)"
HTTP_CODE="$(curl -s -o /dev/null -w '%{http_code}' "$API_BASE/health")"
if [ "$HTTP_CODE" = "200" ]; then
  pass "헬스 체크 200 OK"
else
  fail "헬스 체크 실패 (HTTP $HTTP_CODE) — API 서버가 떠 있는지 확인하세요."
  echo ""
  echo "결과: PASS $PASS_COUNT / FAIL $FAIL_COUNT"
  exit 1
fi

echo "==> [2/5] 봇 설치 URL 확인"
INSTALL_JSON="$(curl -s "$API_BASE/api/v1/guild-installations/install-url")"
INSTALL_URL="$(echo "$INSTALL_JSON" | json_get "d['url']")"
if [ -n "$INSTALL_URL" ]; then
  echo "  설치 URL: $INSTALL_URL"
  echo "  ※ 아직 봇을 설치하지 않았다면 위 URL로 테스트 서버에 봇을 설치하세요."
  pass "설치 URL 발급 성공"
else
  fail "설치 URL 발급 실패 (DISCORD_CLIENT_ID 미설정 가능성): $INSTALL_JSON"
fi

echo "==> [3/5] 수동 동기화 요청 (POST /api/v1/guilds/$GUILD_ID/sync)"
SYNC_CODE="$(curl -s -o /tmp/nullops-sync-resp.json -w '%{http_code}' -X POST "$API_BASE/api/v1/guilds/$GUILD_ID/sync")"
if [ "$SYNC_CODE" = "202" ] || [ "$SYNC_CODE" = "200" ] || [ "$SYNC_CODE" = "201" ]; then
  pass "동기화 요청 접수 (HTTP $SYNC_CODE)"
else
  fail "동기화 요청 실패 (HTTP $SYNC_CODE): $(cat /tmp/nullops-sync-resp.json)"
fi

echo "==> [4/5] 수집 데이터 확인 (최대 30초 폴닝)"
SYNCED=""
for i in $(seq 1 10); do
  GUILD_JSON="$(curl -s "$API_BASE/api/v1/guilds/$GUILD_ID")"
  ROLES="$(echo "$GUILD_JSON" | json_get "d['counts']['roles']")"
  CHANNELS="$(echo "$GUILD_JSON" | json_get "d['counts']['channels']")"
  if [ -n "$ROLES" ] && [ -n "$CHANNELS" ] && [ "$ROLES" -gt 0 ] && [ "$CHANNELS" -gt 0 ]; then
    SYNCED="yes"
    break
  fi
  echo "  대기 중... ($((i * 3))초/30초, roles=${ROLES:-?}, channels=${CHANNELS:-?})"
  sleep 3
done
if [ -n "$SYNCED" ]; then
  pass "수집 완료 — 역할 $ROLES개, 채널 $CHANNELS개"
else
  fail "30초 내에 수집 데이터가 확인되지 않았습니다. 워커 로그와 Discord 권한을 확인하세요."
fi

echo "==> [5/5] 수집기 상태 조회 (collector-status)"
STATUS_JSON="$(curl -s "$API_BASE/api/v1/guilds/$GUILD_ID/collector-status")"
echo "  $STATUS_JSON"
if [ -n "$STATUS_JSON" ]; then
  pass "collector-status 응답 수신"
else
  fail "collector-status 응답 없음"
fi

echo ""
echo "=============================="
echo "결과: PASS $PASS_COUNT / FAIL $FAIL_COUNT"
echo "=============================="
[ "$FAIL_COUNT" -eq 0 ]

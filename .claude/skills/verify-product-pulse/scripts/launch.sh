#!/usr/bin/env bash
# Start one Product Pulse dev server for a verify run and wait until a page renders.
# Usage: launch.sh [port]   (default 3100). Env passed through: PP_FIXTURE_DIR (default ./fixtures),
# PP_TODAY (pin "today" for the Clients pages, YYYY-MM-DD).
set -euo pipefail
PORT="${1:-3100}"
ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
RUN="$ROOT/.verify"
mkdir -p "$RUN"
if [ -f "$RUN/$PORT.pid" ] && kill -0 "$(cat "$RUN/$PORT.pid")" 2>/dev/null; then
  echo "A verify server from an earlier run is still up on port $PORT (pid $(cat "$RUN/$PORT.pid")). Run cleanup.sh $PORT first." >&2
  exit 1
fi
# Two dev servers on one checkout share .next/cache and leak cached results (HANDOVER 8.3).
if pgrep -f "next dev" >/dev/null && ! pgrep -f "next dev -p $PORT" >/dev/null; then
  echo "Another next dev server is running on this machine; refusing to share .next with it." >&2
  exit 1
fi
cd "$ROOT"
# Cached BigQuery results survive restarts in .next/cache (HANDOVER 8.3): clear the data cache so
# this run serves its own fixtures. Only the cache is removed.
rm -rf "$ROOT/.next/cache/fetch-cache"
export PP_FIXTURE_DIR="${PP_FIXTURE_DIR:-$ROOT/fixtures}"
# Sign-in is skipped in development as this user (lib/auth/rules.ts devUser). Role: super, admin or viewer.
export PP_DEV_USER="${PP_DEV_USER:-verify@valify.me:super}"
setsid npx next dev -p "$PORT" >"$RUN/$PORT.log" 2>&1 < /dev/null &
echo $! >"$RUN/$PORT.pid"
# Ready = a real page answers with its H1, not just an open port.
for _ in $(seq 1 90); do
  if curl -fsS "http://localhost:$PORT/service-performance" 2>/dev/null | grep -q "<h1"; then
    echo "READY http://localhost:$PORT (pid $(cat "$RUN/$PORT.pid"), log $RUN/$PORT.log, fixtures $PP_FIXTURE_DIR)"
    exit 0
  fi
  sleep 1
done
echo "Server did not become ready in 90 s. Last log lines:" >&2
tail -20 "$RUN/$PORT.log" >&2
exit 1

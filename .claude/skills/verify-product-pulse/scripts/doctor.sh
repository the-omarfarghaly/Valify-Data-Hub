#!/usr/bin/env bash
# Read-only health check of the verify server started by launch.sh. Usage: doctor.sh [port]
PORT="${1:-3100}"
ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
PIDFILE="$ROOT/.verify/$PORT.pid"
ok=1
say() { printf '%-6s %s\n' "$1" "$2"; if [ "$1" = FAIL ]; then ok=0; fi; return 0; }
if [ -f "$PIDFILE" ] && kill -0 "$(cat "$PIDFILE")" 2>/dev/null; then say OK "process $(cat "$PIDFILE") is running"; else say FAIL "no running verify server for port $PORT (run launch.sh)"; fi
# Socket owners are hidden in this sandbox (ss and lsof see nothing), so check that this run's log
# announced the port and that a next-server process lives in this run's own session.
SERVER=$(pgrep -s "$(cat "$PIDFILE" 2>/dev/null || echo 0)" -f next-server | head -1)
if [ -n "$SERVER" ] && grep -q "localhost:$PORT" "$ROOT/.verify/$PORT.log" 2>/dev/null; then say OK "port $PORT is served by this run (next-server $SERVER)"; else say FAIL "port $PORT is not served by this run"; fi
CODE=$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$PORT/service-performance")
if [ "$CODE" = 200 ]; then say OK "/service-performance answers 200"; else say FAIL "/service-performance answers $CODE"; fi
DIR="${PP_FIXTURE_DIR:-$ROOT/fixtures}"
if [ -d "$DIR" ]; then say OK "fixture folder $DIR has $(ls "$DIR" | wc -l) files"; else say FAIL "fixture folder $DIR is missing (see SKILL.md, Fixtures)"; fi
if grep -q "No local fixture" "$ROOT/.verify/$PORT.log" 2>/dev/null; then say WARN "a page asked for a fixture that does not exist (see the log)"; fi
[ $ok = 1 ] && echo "DOCTOR OK" || { echo "DOCTOR FAILED"; exit 1; }

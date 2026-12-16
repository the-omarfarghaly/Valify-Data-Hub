#!/usr/bin/env bash
# Stop only the server this run started (its own process group). Never by process name.
# Evidence and logs are kept. Usage: cleanup.sh [port]
PORT="${1:-3100}"
ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
PIDFILE="$ROOT/.verify/$PORT.pid"
[ -f "$PIDFILE" ] || { echo "Nothing to stop on port $PORT."; exit 0; }
PID=$(cat "$PIDFILE")
kill -TERM -- "-$PID" 2>/dev/null || true
for _ in 1 2 3 4 5; do kill -0 "$PID" 2>/dev/null || break; sleep 1; done
kill -KILL -- "-$PID" 2>/dev/null || true
rm -f "$PIDFILE"
echo "Stopped verify server $PID (port $PORT). Logs and evidence kept in $ROOT/.verify."

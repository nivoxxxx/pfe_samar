#!/bin/bash

# POSIX shell script to stop all services
# Note: Use stop-all.js for cross-platform compatibility

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PIDS_FILE="$ROOT_DIR/.pids"

echo "🛑 Stopping all services..."

if [ ! -f "$PIDS_FILE" ]; then
  echo "⚠️  No .pids file found. Services may not be running."
  exit 0
fi

while read -r pid; do
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
    kill -TERM "$pid" 2>/dev/null || kill -KILL "$pid" 2>/dev/null || true
    echo "✅ Stopped process $pid"
  fi
done < "$PIDS_FILE"

rm -f "$PIDS_FILE"
echo ""
echo "✨ All services stopped!"


#!/bin/bash

# POSIX shell script to run all services
# Note: Use run-all.js for cross-platform compatibility

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PIDS_FILE="$ROOT_DIR/.pids"

echo "📦 Starting all services..."

# Start services in background
cd "$ROOT_DIR/backend/services/api-gateway" && npm run start > /dev/null 2>&1 &
echo $! >> "$PIDS_FILE"
echo "✅ api-gateway started (PID: $!)"

cd "$ROOT_DIR/backend/services/auth-service" && npm run start > /dev/null 2>&1 &
echo $! >> "$PIDS_FILE"
echo "✅ auth-service started (PID: $!)"

cd "$ROOT_DIR/backend/services/user-service" && npm run start > /dev/null 2>&1 &
echo $! >> "$PIDS_FILE"
echo "✅ user-service started (PID: $!)"

cd "$ROOT_DIR/backend/services/leads-service" && npm run start > /dev/null 2>&1 &
echo $! >> "$PIDS_FILE"
echo "✅ leads-service started (PID: $!)"

cd "$ROOT_DIR/backend/services/vm-service" && npm run start > /dev/null 2>&1 &
echo $! >> "$PIDS_FILE"
echo "✅ vm-service started (PID: $!)"

cd "$ROOT_DIR/backend/services/customer-service" && npm run start > /dev/null 2>&1 &
echo $! >> "$PIDS_FILE"
echo "✅ customer-service started (PID: $!)"

cd "$ROOT_DIR/backend/services/ai-service" && npm run start > /dev/null 2>&1 &
echo $! >> "$PIDS_FILE"
echo "✅ ai-service started (PID: $!)"

cd "$ROOT_DIR/frontend" && npm run dev > /dev/null 2>&1 &
echo $! >> "$PIDS_FILE"
echo "✅ frontend started (PID: $!)"

echo ""
echo "✨ All services started!"
echo "📍 Service URLs:"
echo "   API Gateway: http://localhost:5000"
echo "   Frontend:    http://localhost:5173"
echo ""
echo "💡 Run './scripts/stop-all.sh' to stop all services"


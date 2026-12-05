#!/bin/sh
# First boot on a fresh volume: seed it with the action log / history / agent state from the build.
set -e
mkdir -p "$DATA_DIR"
if [ ! -f "$DATA_DIR/actions.jsonl" ] && [ -d /app/seed ]; then
  cp -r /app/seed/. "$DATA_DIR/"
  echo "seeded $DATA_DIR"
fi
cd /app/agent
exec /app/node_modules/.bin/tsx src/server.ts

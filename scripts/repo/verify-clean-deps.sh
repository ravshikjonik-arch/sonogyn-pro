#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"
COUNT=0
if [[ -d node_modules ]]; then
  COUNT=$(find node_modules -name '* 2*' 2>/dev/null | wc -l | tr -d ' ')
fi
echo "repo_root=$ROOT"
echo "duplicate_iCloud_files=$COUNT"
if [[ "$COUNT" != "0" ]]; then
  echo "FAIL: run: rm -rf node_modules && corepack pnpm install:deps" >&2
  exit 1
fi
echo "OK"
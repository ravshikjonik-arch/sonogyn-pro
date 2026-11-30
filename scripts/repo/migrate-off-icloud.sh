#!/usr/bin/env bash
# Перенос рабочей копии с iCloud Desktop → ~/Developer (без дубликатов «file 2»).
set -euo pipefail

TARGET="${SONOGYN_DEV_ROOT:-$HOME/Developer/sonogyn-pro}"
REMOTE="${SONOGYN_GIT_REMOTE:-git@github.com:ravshikjonik-arch/sonogyn-pro.git}"

echo "Target: $TARGET"

git_ok() {
  [[ -d "$1/.git" ]] && git -C "$1" rev-parse --is-inside-work-tree &>/dev/null
}

if git_ok "$TARGET"; then
  echo "→ git fetch + reset main"
  git -C "$TARGET" fetch origin
  git -C "$TARGET" checkout main 2>/dev/null || git -C "$TARGET" checkout -b main
  git -C "$TARGET" reset --hard origin/main
elif [[ -d "$TARGET" ]]; then
  ALT="$(dirname "$TARGET")/$(basename "$TARGET")-clean"
  echo "⚠ Каталог есть, но .git битый (iCloud). Клонируем в: $ALT"
  TARGET="$ALT"
  mkdir -p "$(dirname "$TARGET")"
  git clone "$REMOTE" "$TARGET"
else
  mkdir -p "$(dirname "$TARGET")"
  echo "→ git clone (без iCloud)"
  git clone "$REMOTE" "$TARGET"
fi

cd "$TARGET"
if command -v pnpm >/dev/null; then
  pnpm install:deps
elif command -v corepack >/dev/null; then
  corepack pnpm install:deps
else
  npm run install:deps
fi
bash scripts/repo/verify-clean-deps.sh

echo ""
echo "✓ Готово. В Cursor: File → Open Folder → $TARGET"
echo "  Скопируйте локально: apps/web/.env.local, apps/mobile/.env (не в git)."
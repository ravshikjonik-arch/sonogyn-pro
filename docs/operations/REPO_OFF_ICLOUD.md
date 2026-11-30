# Перенос репозитория с iCloud (Desktop)

**Зачем:** дубликаты macOS (`file 2.js`) в `node_modules` ломают iOS ReactCodegen и Metro.

## Ежедневная проверка (в текущей папке)

```bash
bash scripts/repo/verify-clean-deps.sh
```

Ожидание: `duplicate_iCloud_files: 0`.

## Разовый перенос (ручной, ~15–30 мин)

| # | Действие |
|---|----------|
| 1 | Закрыть `pnpm dev`, Metro, Xcode |
| 2 | `mkdir -p ~/Developer` |
| 3 | Скопировать проект (не синхронизировать Desktop): |

```bash
rsync -a --exclude node_modules --exclude .git/objects \
  "/Users/yakrav7700/Desktop/05-04-2026_11-45-39/" \
  "$HOME/Developer/sonogyn-pro/"
```

| 4 | В Cursor: **File → Open Folder** → `~/Developer/sonogyn-pro` |
| 5 | В iCloud (Настройки): снять синхронизацию со **старой** папки на Desktop после проверки |
| 6 | В новой папке: |

```bash
cd ~/Developer/sonogyn-pro
corepack pnpm install:deps
bash scripts/repo/verify-clean-deps.sh
cd apps/mobile/ios && pod install
```

## Smoke после переноса

```bash
corepack pnpm --filter @repo/mobile check
corepack pnpm typecheck
```

См. также `docs/operations/IOS_BUILD_ICLOUD.md`.
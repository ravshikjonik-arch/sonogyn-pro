# Smoke: mobile + prod brain

**Персона:** врач-практик · **API:** `https://sonogyn-pro.ru`

## Подготовка

`apps/mobile/.env`: `EXPO_PUBLIC_WEB_APP_URL` и `EXPO_PUBLIC_API_BASE_URL` → prod.

```bash
bash scripts/repo/verify-clean-deps.sh
corepack pnpm --filter @repo/mobile check
```

## iOS симулятор

```bash
cd apps/mobile && npx expo run:ios --device "iPhone 17 Pro"
```

## Android (быстрее раздача APK)

```bash
cd apps/mobile && npx expo run:android
# или EAS: docs/operations/EAS_BUILD_REMINDER.md
```

## Чеклист в приложении

| # | Действие | OK |
|---|----------|-----|
| 1 | Tools → O-RADS wizard → до категории | |
| 2 | Шаг ЦДК (step5): кнопка **i** → выдержка лексикона | |
| 3 | Итог + дисклеймер | |
| 4 | IOTA bridge (если есть вкладка) | |
| 5 | Prod brain (браузер): `/ai/consultants/brain`, `lexiconChunks` ≥ 150 | |

```bash
curl -s https://sonogyn-pro.ru/api/ai/brain -H "User-Agent: Mozilla/5.0" | jq '{lexiconChunks, privateBooksLoaded}'
```

Дисклеймер: справочно, не диагноз.
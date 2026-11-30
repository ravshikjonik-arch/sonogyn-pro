# Единый лексикон + brain + книги — prod checklist

**Статус:** `main` · **prod OK** · лексикон **87** записей · UI «i» в O-RADS web/mobile.

## Smoke

```bash
curl -s https://sonogyn-pro.ru/api/ai/brain -H "User-Agent: Mozilla/5.0" \
  | jq '{lexiconChunks, privateBooksLoaded, evidenceCapable}'

curl -s "https://sonogyn-pro.ru/api/ai/lexicon/term?q=MUSA%20JZ" -H "User-Agent: Mozilla/5.0" \
  | jq '{found, topic, excerpt}'

SONOGYN_BRAIN_URL=https://sonogyn-pro.ru pnpm brain:verify
```

Ожидание: `lexiconChunks` ≥ **87**, `privateBooksLoaded` ≥ **1**, verify **All checks passed**.

## UI

`/ai/consultants/brain` — бейдж **СЕРВЕРНЫЙ МОЗГ · лексикон N · книги M**; lookup идёт через API.

## Обновление лексикона

1. Редактировать `packages/knowledge-bus/src/lexicon/ultrasound-lexicon.json` или FAQ → `pnpm lexicon:build`.
2. `cd packages/knowledge-bus && node --import tsx --test src/lexicon/lexiconPack.test.ts`
3. Push → CI → Vercel.

## Расширение до 168 записей

| Источник | Результат |
|----------|-----------|
| `pnpm lexicon:build` из `UNIFIED_LEXICON_FAQ.md` | **87** entries (2026-11-30) |
| Цель FAQ в шапке | **168** — нужен **полный** `ultrasound-lexicon.json` v1.1 вне репо или расширение FAQ |

Действие: подставить полный JSON в `packages/knowledge-bus/src/lexicon/ultrasound-lexicon.json` → тесты → push (API без смены).

Док: `docs/education/LEXICON_INTEGRATION.md` · FAQ: `docs/education/UNIFIED_LEXICON_FAQ.md`
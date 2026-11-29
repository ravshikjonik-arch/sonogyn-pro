# Единый лексикон + brain + книги — prod checklist

**Статус:** `main` @ `85b75813+` · **prod OK** (2026-11-29).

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

Подставить полный `ultrasound-lexicon.json` v1.1 (если есть отдельный файл) — без смены API.

Док: `docs/education/LEXICON_INTEGRATION.md` · FAQ: `docs/education/UNIFIED_LEXICON_FAQ.md`
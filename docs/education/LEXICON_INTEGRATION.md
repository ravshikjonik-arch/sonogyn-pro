# Единый лексикон УЗИ — внедрение в платформу

## Источники

| Артефакт | Путь |
|----------|------|
| FAQ программы (для людей) | `docs/education/UNIFIED_LEXICON_FAQ.md` |
| Машинный лексикон v1.1 | `packages/knowledge-bus/src/lexicon/ultrasound-lexicon.json` |
| Паки для мозга | `lexiconKnowledgePacks()` → `lexicon-{system}` |

## Обновление JSON из FAQ

```bash
pnpm lexicon:build
cd packages/knowledge-bus && node --import tsx --test src/lexicon/lexiconPack.test.ts
```

## Где работает

- **Серверный brain** (`prepareBrainBundle`) — BM25 lookup по терминам.
- **GET /api/ai/brain** — поле `lexiconChunks`.
- **GET /api/ai/lexicon/term?q=...** — краткая выдержка для кнопки «i» (без публичной страницы).
- **Не публично** — отдельных SEO-страниц лексикона нет; цитаты ≤200 симв. в ответе API.

## Дальше (отдельные этапы)

- Кнопка «i» в O-RADS/BI-RADS → `termId`.
- Lint «нежелательных формулировок» в structured report.
- Quiz-bank из `entries`.

Дисклеймер: справочно; категорию и диагноз определяет врач.
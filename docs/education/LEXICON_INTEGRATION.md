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
- **GET /api/ai/brain** — поле `lexiconChunks` (prod: **87** на 2026-11-29).
- **GET /api/ai/lexicon/term?q=...** — краткая выдержка для кнопки «i» (без публичной страницы).
- **UI** — при `lexiconChunks > 0` все запросы brain на сервер (`brain-routing`).
- **Не публично** — отдельных SEO-страниц лексикона нет; цитаты ≤200 симв. в ответе API.

Prod smoke: `docs/operations/LEXICON_BRAIN_PROD.md`.

## UI «i» (пилот)

- Web O-RADS: `LexiconTermHint` → `GET /api/ai/lexicon/term?q=...` (color score, шаги step5 wizard).
- Учебные case-01…10: `OradsReferatExampleGallery` — группы по `sectionId` реферата, в wizard / стратификации.

## Дальше (отдельные этапы)

- BI-RADS / TI-RADS — такой же `LexiconTermHint`.
- Lint «нежелательных формулировок» в structured report.
- Quiz-bank из `entries`.

Дисклеймер: справочно; категорию и диагноз определяет врач.
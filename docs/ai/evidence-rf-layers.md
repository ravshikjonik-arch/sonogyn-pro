# Evidence: КР РФ первым слоем

## Поведение

| Режим `corpusMode` | Поиск |
|--------------------|--------|
| **all** (по умолчанию в Evidence Assistant) | Два слоя: сначала КР/НПА РФ + vault, затем PubMed и международные; в выдаче КР закреплены в верхней части. |
| **rf_kr** | Только каталог КР МЗ РФ (+ vault по теме). |
| **rf_npa** / **rf_all** | НПА и протоколы РФ. |
| **rcog** | RCOG Green-top (UK), не заменяет КР РФ. |

Клинический мозг (`+ Evidence`): **авто** → `inferCorpusMode` (по умолчанию **all**: сначала КР МЗ РФ, ниже Cochrane, PubMed и международные гайдлайны). **rf_kr** — только если врач просит «только КР» или выбирает этот корпус. Чат, агент Evidence и поиск без указанного корпуса используют тот же порядок.

## Код

- `packages/evidence-retrieval/src/orchestrator.ts` — `searchEvidenceLayered`
- `packages/evidence-retrieval/src/corpus-mode.ts` — провайдеры слоёв
- `packages/evidence-retrieval/src/ranker.ts` — boost КР над PubMed в режиме `all`

## Дальше

Полнота КР в каталоге: `pnpm sync:guidelines` → `synced-kr-mz-rf.json` (**full scope**, ~596 взрослых по API МЗ РФ на `2026-12-01`) + ingested vault. Полный текст — отдельный ingest/vault.
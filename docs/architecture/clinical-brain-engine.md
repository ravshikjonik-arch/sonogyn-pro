# Clinical Brain Engine — единая архитектура

**Персоны:** 👨‍⚕️ врач · 🎓 ординатор (тот же UI, упрощённые подсказки).

## Слои (снизу вверх)

| Слой | Пакет / путь | Содержимое |
|------|----------------|------------|
| **Движки** | `packages/medical-calculations` | КТР, NT, FIGO, O-RADS tools, `ClinicalBrain` роутер |
| **Шина знаний** | `packages/knowledge-bus` | BM25, builtin packs, FMF (`createClinicalKnowledgeBus`) |
| **Приватные книги** | `bookLoader` + Supabase `clinical-book-packs` | Только сервер, `private: true` |
| **Единый лексикон** | `@repo/knowledge-bus/lexicon` + `ultrasound-lexicon.json` | IOTA/IETA/MUSA/O-RADS… в шине brain (git, не публичный атлас) |
| **Evidence** | `packages/evidence-retrieval` + orchestrator | PubMed, КР МЗ РФ, vault (опция `+ Evidence`) |
| **LLM слоты** | `@repo/edge-llm` | Ollama localhost, не на prod |
| **Сборка** | `apps/web/lib/edge/brain-server.ts` | Singleton bus + brain + llmBrain |
| **API** | `POST/GET /api/ai/brain` | Единая точка с `ensureBookPacks()` |
| **UI** | `ClinicalBrainClient` | Расчёты офлайн при сбое; при книгах на сервере — запросы на API |

## Поток запроса

```mermaid
flowchart TB
  UI[ClinicalBrainClient]
  API[/api/ai/brain/]
  EP[ensureBookPacks]
  BUS[KnowledgeBus]
  BR[ClinicalBrain]
  EV[Evidence orchestrator]

  UI -->|книги / evidence / llm| API
  UI -->|fallback офлайн| BR
  API --> EP --> BUS
  EP -->|remote + local| BOOKS[book packs]
  BOOKS --> BUS
  API --> BR
  BR --> BUS
  API --> EV
```

## Где что живёт

- **Один bus на prod-инстанс** — встроенные паки + FMF + книги после `ensureBookPacks`.
- **Клиент** — тот же `createClinicalKnowledgeBus` для офлайн-расчётов; книги не в bundle (объём + авторское право).
- **Ингest** — `_ingest` → `ingest.py` → `upload:book-packs` → Storage.

## Env

| Переменная | Назначение |
|------------|------------|
| `KNOWLEDGE_PACKS_SUPABASE_BUCKET` | Prod книги |
| `KNOWLEDGE_PACKS_DIR` | Локальные паки на сервере (редко) |
| `KNOWLEDGE_PACKS_RELOAD_MS` | Интервал перезагрузки паков с Storage (default 5 мин) |

## Проверка

```bash
pnpm brain:verify
curl -s https://sonogyn-pro.ru/api/ai/brain | jq '.privateBooksLoaded'
```

Дисклеймер: справочно; решение за врачом.
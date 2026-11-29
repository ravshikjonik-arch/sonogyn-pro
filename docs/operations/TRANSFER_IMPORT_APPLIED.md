# Что импортировано из `sonogyn-pro-changes-3.zip` (вариант A)

| Файл | Действие |
|------|----------|
| `packages/knowledge-bus/src/bookLoader.ts` | **Добавлен** |
| `packages/knowledge-bus/src/bookLoader.test.ts` | **Добавлен** |
| `packages/knowledge-bus/src/index.ts` | экспорт `bookLoader` |
| `scripts/ingest/ingest.py` | **Добавлен** |
| `scripts/ingest/manifest.example.json` | **Добавлен** |
| `apps/web/lib/edge/brain-server.ts` | **merge**: `loadBookPacksFromDir` + `ensureBookPacks` (без отката dev-rebuild) |
| `.gitignore` | `_ingest/`, `.tmp-zip-review/` |

## Не перезаписывали (main новее)

- `clinicalBrain.ts`, `/api/ai/brain`, `ClinicalBrainClient`, **Clinical Copilot**
- 24 файла с отличиями — см. `TRANSFER_IMPORT_REPORT.md`

## Проверка

```bash
node scripts/compare-transfer-bundle.mjs
cd packages/knowledge-bus && node --import tsx --test src/*.test.ts
pnpm brain:verify
```

## Ingest книг (локально)

```bash
# исходники PDF в _ingest/ (не в git)
python3 scripts/ingest/ingest.py --manifest scripts/ingest/manifest.example.json
# опционально: KNOWLEDGE_PACKS_DIR=packages/knowledge-engine/packs
```
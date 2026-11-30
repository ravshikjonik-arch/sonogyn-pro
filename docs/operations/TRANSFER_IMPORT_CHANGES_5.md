# sonogyn-pro-changes-5.zip — что применено (2026-11-30)

Источник: `_transfer/files-final/` в архиве. Сравнение: `node scripts/compare-transfer-bundle.mjs .tmp-zip-review/_transfer/files-final`.

## Уже было в main (идентично или новее)

- Контрацепция, лексикон **v1.3** (+ `v13-normalize` в main), FMF screening/assessment, `bookLoader`, ingest, `CalculatorSourceBadge`, большинство knowledge-bus/medical-calculations тестов.
- **PROTECT — не перезаписывали:** `brain/route.ts`, `ClinicalBrainClient.tsx`, `clinicalBrain.ts`; в `brain-server.ts` — только **+calc2Pack**, без отката `lexiconKnowledgePacks` / remote books.

## Применено: изменение №11 «Калькуляторы 2.0»

| Компонент | Файлы |
|-----------|--------|
| Движки | `pul`, `vteOb`, `gdm`, `figoStaging`, `pph`, `labIndices`, `roma`, `calc2Pack` |
| API | `POST/GET /api/calcs2` (+ Zod на POST) |
| Web UI | `/tools/calc/ob/{pul,vte,gdm,pph}`, `/tools/calc/gyn/{figo,roma,lab-indices}` |
| Меню | `ObCalcMenu.tsx`, `tools/calc/gyn/page.tsx` |
| Мозг | `brain-server.ts` → `bus.registerPack(calc2Pack())` |

## Проверка

```bash
cd packages/medical-calculations && node --import tsx --test src/clinical2.test.ts
# → 37/37
pnpm --filter @repo/web exec playwright test tests/e2e/calcs2-smoke.spec.ts
bash scripts/smoke/calcs2-prod-smoke.sh
```

## Закрытие хвостов (SEO / e2e)

- `calculator-seo-registry.ts` + `indexable-routes.ts` — 7 маршрутов Calc 2.0
- `layout.tsx` с `calculatorPageMetadata` у каждой страницы
- `tests/e2e/calcs2-smoke.spec.ts`, a11y — `/tools/calc/ob/pul`
- Prod: deploy `327306f7`+ после пуша хвостов

Дисклеймер CDS на страницах и в результатах движков — не удалять.

## Не делали из архива

- Полное `cp files-final/*` (ломает consensus-rooms, nav, copilot).
- `knowledge-bus/src/lexicon.ts` (другая архитектура; в main — `lexiconPack.ts` + v1.3).

Промт в архиве: `CALC2-ПРОМТ-№11.md`, общий: `README-ПРИМЕНЕНИЕ.md`.
# Импорт sonogyn-pro-changes-3.zip (дифференциальный)

Сгенерировано: 2026-11-29T14:59:11.961Z

| Статус | Кол-во |
|--------|--------|
| Идентичны main | 33 |
| Отличаются (main новее / merge вручную) | 23 |
| **PROTECT** (Clinical Copilot — не трогать) | 4 |
| **Импортировано из zip** (не было в main) | см. коммит |

## PROTECT

- `apps/web/app/api/ai/brain/route.ts`
- `apps/web/components/clinical-assistant/ClinicalBrainClient.tsx`
- `apps/web/lib/edge/brain-server.ts`
- `packages/medical-calculations/src/clinicalBrain.ts`

## Идентичны (уже в main)

- `apps/web/components/calculators/CalculatorSourceBadge.tsx`
- `apps/web/components/calculators/ob/ObCalcMenu.tsx`
- `apps/web/components/education/FmfCalculatorsHubClient.tsx`
- `apps/web/components/education/FmfScreening11Client.tsx`
- `packages/edge-llm/package.json`
- `packages/edge-llm/src/brainLlm.ts`
- `packages/edge-llm/src/edge-llm.test.ts`
- `packages/edge-llm/src/index.ts`
- `packages/edge-llm/src/ollama.ts`
- `packages/edge-llm/tsconfig.json`
- `packages/evidence-retrieval/src/registry/fmfKnowledge.ts`
- `packages/knowledge-bus/package.json`
- `packages/knowledge-bus/src/bm25.ts`
- `packages/knowledge-bus/src/bookLoader.test.ts`
- `packages/knowledge-bus/src/bookLoader.ts`
- `packages/knowledge-bus/src/bus-extended.test.ts`
- `packages/knowledge-bus/src/bus.ts`
- `packages/knowledge-bus/src/index.ts`
- `packages/knowledge-bus/src/knowledge-bus.test.ts`
- `packages/knowledge-bus/src/packs.ts`
- `packages/knowledge-bus/src/pubmed.ts`
- `packages/knowledge-bus/src/types.ts`
- `packages/knowledge-bus/src/visionChecklists.ts`
- `packages/knowledge-bus/tsconfig.json`
- `packages/medical-calculations/src/bishop.ts`
- `packages/medical-calculations/src/fmfAssessment.test.ts`
- `packages/medical-calculations/src/fmfAssessment.ts`
- `packages/medical-calculations/src/fmfScreening.test.ts`
- `packages/medical-calculations/src/myomaFigo.test.ts`
- `packages/medical-calculations/src/myomaFigo.ts`
- `packages/medical-calculations/src/vbac.ts`
- `scripts/ingest/ingest.py`
- `scripts/ingest/manifest.example.json`

## Отличаются (не перезаписывали)

- `.gitignore`
- `apps/web/app/(clinical)/ai/consultants/brain/page.tsx`
- `apps/web/app/(clinical)/tools/calc/fmf/page.tsx`
- `apps/web/app/(clinical)/tools/calc/ob/bishop/page.tsx`
- `apps/web/app/(clinical)/tools/calc/ob/fetal-weight/page.tsx`
- `apps/web/app/(clinical)/tools/calc/ob/vbac/page.tsx`
- `apps/web/app/(clinical)/tools/calc/rads/iota/page.tsx`
- `apps/web/app/(clinical)/tools/calc/rads/ti-rads/page.tsx`
- `apps/web/app/(clinical)/tools/refs/fmf-11-13/page.tsx`
- `apps/web/lib/nav/domain-hubs.ts`
- `apps/web/package.json`
- `packages/edge-llm/src/provider.ts`
- `packages/evidence-retrieval/src/registry/fmf-chunks.json`
- `packages/evidence-retrieval/src/registry/fmfKnowledge.test.ts`
- `packages/evidence-retrieval/src/registry/international-standards.json`
- `packages/evidence-retrieval/src/registry/registry.test.ts`
- `packages/evidence-retrieval/src/registry/registry.ts`
- `packages/medical-calculations/src/clinicalBrain.test.ts`
- `packages/medical-calculations/src/fmfScreening.ts`
- `packages/medical-calculations/src/index.ts`
- `packages/medical-calculations/src/toolContract.ts`
- `packages/medical-calculations/src/toolRegistry.test.ts`
- `packages/medical-calculations/src/toolRegistry.ts`

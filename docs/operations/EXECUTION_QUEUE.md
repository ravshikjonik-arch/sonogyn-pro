# Очередь выполнения (mobile / infra) — 2026-11-30

| # | Этап | Статус | Артефакт |
|---|------|--------|----------|
| 1 | iCloud: verify deps | ✅ `duplicate_iCloud_files=0` | `scripts/repo/verify-clean-deps.sh` |
| 1b | Физический перенос на `~/Developer` | 🟡 клон `~/Developer/sonogyn-pro-clean` (депсы — вручную) | `migrate-off-icloud.sh` |
| 2 | EAS Android preview APK | 🟡 `50c1ea43` (27.11) — пересобрать после Calc2/`327306f7` | `EAS_BUILD_REMINDER.md` |
| 2b | Calc 2.0 SEO + e2e + prod smoke | ✅ prod **`119a4f64`** | `calcs2-prod-smoke.sh` |
| 2c | Evidence: КР первым слоем | ✅ `corpusMode=all` layered + дефолты UI | `docs/ai/evidence-rf-layers.md` |
| 2d | КР МЗ РФ полный рубрикатор | ✅ **596** в `synced-kr-mz-rf.json` (`pnpm sync:guidelines`) | `/tools/refs/guidelines` |
| 3 | Лексикон **87** в prod + UI «i» | ✅ Web/Mobile O-RADS, API term, группы FAQ в JSON | `LEXICON_INTEGRATION.md` |
| 3b | Лексикон **v1.3** (~173 записи) | ✅ prod `lexiconChunks=173`, verify OK | `LEXICON_BRAIN_PROD.md` |
| 4 | Mobile O-RADS «i» | ✅ wizard step5 + Unified ЦДК | `LexiconTermHint.tsx` |
| 5 | Smoke mobile | 📋 чеклист | `docs/operations/MOBILE_SMOKE_BRAIN.md` |

**Следующий шаг (1b):** `bash scripts/repo/migrate-off-icloud.sh` → открыть `~/Developer/sonogyn-pro` в Cursor + перенести `.env.local`.

**iOS EAS:** ~1 дек после сброса квоты — та же напоминалка.
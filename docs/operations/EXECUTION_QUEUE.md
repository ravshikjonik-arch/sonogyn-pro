# Очередь выполнения (mobile / infra) — 2026-11-30

| # | Этап | Статус | Артефакт |
|---|------|--------|----------|
| 1 | iCloud: verify deps | ✅ `duplicate_iCloud_files=0` | `scripts/repo/verify-clean-deps.sh` |
| 1b | Физический перенос на `~/Developer` | ⏳ **вручную** | `docs/operations/REPO_OFF_ICLOUD.md` |
| 2 | EAS Android preview APK | 🔄 в очереди EAS | `docs/operations/EAS_BUILD_REMINDER.md` |
| 3 | Лексикон **87** в prod + UI «i» | ✅ Web/Mobile O-RADS, API term, группы FAQ в JSON | `LEXICON_INTEGRATION.md` |
| 3b | Лексикон **168** | ⏸ нужен полный JSON v1.1 вне FAQ | `docs/operations/LEXICON_BRAIN_PROD.md` |
| 4 | Mobile O-RADS «i» | ✅ wizard step5 + Unified ЦДК | `LexiconTermHint.tsx` |
| 5 | Smoke mobile | 📋 чеклист | `docs/operations/MOBILE_SMOKE_BRAIN.md` |

**Следующий ручной шаг:** rsync → `~/Developer/sonogyn-pro` + открыть в Cursor.

**iOS EAS:** ~1 дек после сброса квоты — та же напоминалка.
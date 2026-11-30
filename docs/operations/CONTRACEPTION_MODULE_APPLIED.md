# Изменение №10 — модуль контрацепции (из `sonogyn-pro-changes-4.zip`)

Источник: `Downloads/sonogyn-pro-changes-4.zip` → `.tmp-zip-review/changes-4/_transfer/files-final` (**72 файла**).

## Перенесено (точечно, без перезаписи brain/lexicon)

| Артефакт | Путь |
|----------|------|
| Пакет MEC/SPR | `packages/contraception-engine/**` |
| Страница | `apps/web/app/(clinical)/tools/contraception/page.tsx` + UI `components/contraception/ContraceptionToolClient.tsx` |
| API | `apps/web/app/api/contraception/route.ts` |
| Зависимость | `apps/web/package.json` → `@repo/contraception-engine` |
| Мозг | `apps/web/lib/edge/brain-server.ts` → `mecPack()` |
| Next | `next.config.ts` → `transpilePackages` |
| Навигация | `domain-hubs.ts` → карточка в хабе гинекологии |
| Поиск / mobile | `clinical-tools` catalog + `contraception_hub` |
| SEO | `calculator-seo-registry` + `contraception/layout.tsx` |
| Knowledge graph | `knowledge-links.ts` → nosology `contraception` |
| API Zod | `POST /api/contraception` |

**Не трогали:** остальные 63 файла из zip (knowledge-bus, clinicalBrain из бандла и т.д.) — текущий `main` новее по книгам/лексикону.

## Проверка

```bash
cd packages/contraception-engine && node --import tsx --test src/*.test.ts   # 14/14
pnpm dev:web   # /tools/contraception
curl -s http://localhost:3000/api/contraception | head
```

POST API: `{ "type": "lookup", "conditionId": "..." }` · `pregnancyCheck` · `missedCoc`.

## Доступность (a11y)

- Семантика: `<main>`, `fieldset`/`legend`, `radiogroup`/`radio`, `caption` таблицы
- Категории MEC: цифра + `sr-only` с текстом легенды (не только цвет)
- Мобильная вёрстка: карточки методов; с `md+` — таблица
- `aria-live`, `aria-busy`, focus на панель результата после lookup
- `motion-reduce` для спиннеров и sticky blur
- Axe smoke: `/tools/contraception` в `tests/e2e/a11y-smoke.spec.ts`

## Видимость для врача

- Боковое меню клиники · хаб `/tools` · `/home` · `Ctrl+K` (platform-nav)
- **Стол приёма** `/tools/calc/appointment` — блок «часто на приёме» + полоса ReceptionDeskStrip
- **Чек-лист АГ** — блок «Справочники на приёме»
- Калькуляторы гинекологии — секция «Приём АГ»

## Остальное из zip (по желанию)

Полный merge 72 файлов — отдельный этап (риск регрессии brain/lexicon).

Коммит/push — только по явному запросу (см. `CONTRACEPTION-ПРОМТ.md`).
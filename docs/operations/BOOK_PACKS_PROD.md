# Book-паки на production (brain, без публичных страниц)

## Архитектура

```
ingest → packages/knowledge-engine/packs/*.json (локально, gitignore)
              ↓
   upload-book-packs-supabase.mjs  →  Supabase Storage (private bucket)
              ↓
   prepareBrainBundle() + ensureBookPacks()  →  KnowledgeBus (только сервер, reload ~5 мин)
              ↓
   ответ врачу: выдержка ≤200 симв. + атрибуция
```

Fallback: паки в trace деплоя (`outputFileTracingIncludes` для `/api/ai/brain`), если в билде есть файлы.

## Шаг 1 — локально (уже сделано)

```bash
pnpm ingest:books
```

## Шаг 2 — bucket в Supabase

1. Dashboard → Storage → **New bucket**
2. Имя: `clinical-book-packs`
3. **Public bucket: OFF**
4. RLS: доступ только **service role** (по умолчанию для private)

## Шаг 3 — залить паки

Из корня monorepo, с ключами из `apps/web/.env.local`:

```bash
export $(grep -E '^(NEXT_PUBLIC_SUPABASE_URL|SUPABASE_SERVICE_ROLE_KEY)=' apps/web/.env.local | xargs)
node scripts/upload-book-packs-supabase.mjs
```

Скрипт делает `upsert` всех `*.json` из `packages/knowledge-engine/packs/`.

## Шаг 4 — Vercel env (Production)

| Variable | Value |
|----------|--------|
| `KNOWLEDGE_PACKS_SUPABASE_BUCKET` | `clinical-book-packs` |
| `SUPABASE_SERVICE_ROLE_KEY` | уже есть для web |
| `NEXT_PUBLIC_SUPABASE_URL` | уже есть |

Опционально fallback на диск в образе: положить паки в CI перед build (не в git) + без bucket.

## Шаг 5 — деплой и smoke

```bash
# после merge/push
curl -s https://sonogyn-pro.ru/api/ai/brain -H "User-Agent: Mozilla/5.0" | jq '.privateBooksLoaded'
```

Ожидаем `≥ 1` (после upload без деплоя — до 5 мин или новый инстанс).

## UI

При `privateBooksLoaded ≥ 1` страница `/ai/consultants/brain` шлёт запросы на сервер (бейдж «СЕРВЕРНЫЙ МОЗГ»). Архитектура: `docs/architecture/clinical-brain-engine.md`.

```bash
SONOGYN_BRAIN_URL=https://sonogyn-pro.ru pnpm brain:verify
```

## Безопасность

- Bucket **не публичный** — клиент не скачивает книги.
- Не коммитить PDF/паки.
- Только материалы с правом хранения.
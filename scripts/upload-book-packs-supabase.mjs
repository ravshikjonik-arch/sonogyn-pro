#!/usr/bin/env node
/**
 * Загрузка приватных book-паков в Supabase Storage (prod brain).
 *
 * Env (apps/web/.env.local или export):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   KNOWLEDGE_PACKS_SUPABASE_BUCKET (default: clinical-book-packs)
 *
 * Usage:
 *   node scripts/upload-book-packs-supabase.mjs
 *   node scripts/upload-book-packs-supabase.mjs packages/knowledge-engine/packs
 */
import { createClient } from "@supabase/supabase-js";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const packsDir = process.argv[2] || path.join(process.cwd(), "packages/knowledge-engine/packs");
const bucket = (process.env.KNOWLEDGE_PACKS_SUPABASE_BUCKET || "clinical-book-packs").trim().toLowerCase();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!url || !key) {
  console.error("Нужны NEXT_PUBLIC_SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY");
  process.exit(2);
}

const admin = createClient(url, key, { auth: { persistSession: false } });

async function ensureBucket() {
  const { data: buckets } = await admin.storage.listBuckets();
  if (buckets?.some((b) => b.name === bucket)) return;
  const { error } = await admin.storage.createBucket(bucket, { public: false });
  if (error) {
    console.error("createBucket:", error.message);
    console.error("Создайте bucket", bucket, "вручную в Supabase (Private), затем повторите.");
    process.exit(1);
  }
  console.log("Создан private bucket:", bucket);
}

const names = (await readdir(packsDir)).filter((n) => n.endsWith(".json"));
if (names.length === 0) {
  console.error("Нет JSON в", packsDir, "— сначала pnpm ingest:books");
  process.exit(1);
}

await ensureBucket();

let ok = 0;
for (const name of names) {
  const body = await readFile(path.join(packsDir, name));
  const { error } = await admin.storage.from(bucket).upload(name, body, {
    contentType: "application/json",
    upsert: true,
  });
  if (error) {
    console.error("FAIL", name, error.message);
  } else {
    ok += 1;
    console.log("OK", name, `${Math.round(body.length / 1024)} KiB`);
  }
}

console.log(`\nГотово: ${ok}/${names.length} → bucket '${bucket}'`);
console.log("Vercel env: KNOWLEDGE_PACKS_SUPABASE_BUCKET=" + bucket);
console.log("Проверка после деплоя: GET /api/ai/brain → privateBooksLoaded ≥ 1");
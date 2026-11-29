import "server-only";

import { createClient } from "@supabase/supabase-js";

import {
  knowledgePackFromBookJson,
  type LoadBookPacksResult,
} from "@repo/knowledge-bus/bookLoader";

const DEFAULT_BUCKET = "clinical-book-packs";

function supabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/**
 * Приватные book-паки из Supabase Storage (bucket не публичный).
 * Env: KNOWLEDGE_PACKS_SUPABASE_BUCKET (default clinical-book-packs)
 */
export async function loadBookPacksFromSupabase(): Promise<LoadBookPacksResult> {
  const empty: LoadBookPacksResult = { packs: [], loaded: 0, skipped: [] };
  const bucket = (process.env.KNOWLEDGE_PACKS_SUPABASE_BUCKET?.trim() || DEFAULT_BUCKET).toLowerCase();
  const admin = supabaseAdmin();
  if (!admin) return empty;

  const { data: listed, error: listError } = await admin.storage.from(bucket).list("", {
    limit: 200,
    sortBy: { column: "name", order: "asc" },
  });
  if (listError || !listed?.length) return empty;

  const result: LoadBookPacksResult = { packs: [], loaded: 0, skipped: [] };
  for (const item of listed) {
    const name = item.name;
    if (!name.endsWith(".json") || name === "index.json") continue;
    try {
      const { data, error } = await admin.storage.from(bucket).download(name);
      if (error || !data) {
        result.skipped.push(name);
        continue;
      }
      const text = await data.text();
      const raw = JSON.parse(text) as unknown;
      const pack = knowledgePackFromBookJson(raw, name);
      if (!pack) {
        result.skipped.push(name);
        continue;
      }
      result.packs.push(pack);
      result.loaded += 1;
    } catch {
      result.skipped.push(name);
    }
  }
  return result;
}
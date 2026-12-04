import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { NextResponse } from "next/server";
import { z } from "zod";

import { GRLS_EXTRACT_NOTE, searchGrls, searchGrlsPartition, type GrlsHit, type GrlsIndex } from "@/lib/pharmacy/grls-search";
import { pharmacyBrainCard } from "@/lib/pharmacy/pharmacy-brain";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { RL } from "@/lib/security/rate-limit-config";
import { rateLimitKeyFromRequest } from "@/lib/security/request-client";
import { requireSupabaseUserOrOpenAccess } from "@/lib/security/require-user";
import { createClient } from "@/utils/supabase/server";

export const runtime = "nodejs";

let catalog: GrlsIndex | null = null;

function loadCatalog(): GrlsIndex {
  if (catalog) return catalog;
  const candidates = [
    join(process.cwd(), "lib/pharmacy/grls-index.json"),
    join(process.cwd(), "apps/web/lib/pharmacy/grls-index.json"),
  ];
  const path = candidates.find((candidate) => existsSync(candidate));
  if (!path) throw new Error("GRLS index is missing");
  catalog = JSON.parse(readFileSync(path, "utf8")) as GrlsIndex;
  return catalog;
}

const QuerySchema = z.object({
  q: z.string().max(200).optional().default(""),
  limit: z.coerce.number().int().min(1).max(40).optional(),
});

export async function GET(request: Request) {
  const supabase = await createClient();
  const auth = await requireSupabaseUserOrOpenAccess(request, supabase);
  const rlKey = auth.ok ? `pharmacy-grls:${auth.userId}` : rateLimitKeyFromRequest(request, "pharmacy-grls");
  const rl = await consumeRateLimit(rlKey, RL.evidenceSearch.limit, RL.evidenceSearch.windowMs);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Слишком много запросов." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
    );
  }

  const url = new URL(request.url);
  const parsed = QuerySchema.safeParse({
    q: url.searchParams.get("q") ?? "",
    limit: url.searchParams.get("limit") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Запрос слишком длинный." }, { status: 400 });
  }

  const index = loadCatalog();
  const query = parsed.data.q.trim();
  const items = query ? searchGrls(index, query, { limit: parsed.data.limit ?? 25 }) : [];
  const partition = query ? searchGrlsPartition(index, query) : { active: [], other: [], activeCount: 0, otherCount: 0 };
  const withBrain = (hit: GrlsHit) => ({ ...hit, forBrain: pharmacyBrainCard(hit) });

  return NextResponse.json({
    source: index.source,
    sourceUrl: index.sourceUrl,
    registryUrl: index.registryUrl,
    revision: index.revision,
    createdAt: index.createdAt,
    count: index.count,
    note: GRLS_EXTRACT_NOTE,
    query: parsed.data.q,
    items: items.map(withBrain),
    active: partition.active.map(withBrain),
    other: partition.other.map(withBrain),
    activeCount: partition.activeCount,
    otherCount: partition.otherCount,
  });
}

import { NextResponse } from "next/server";
import { z } from "zod";

import indexJson from "@/lib/pharmacy/grls-index.json";
import { GRLS_EXTRACT_NOTE, searchGrls, type GrlsIndex } from "@/lib/pharmacy/grls-search";
import { consumeRateLimit } from "@/lib/security/rate-limit";
import { RL } from "@/lib/security/rate-limit-config";
import { rateLimitKeyFromRequest } from "@/lib/security/request-client";
import { requireSupabaseUserOrOpenAccess } from "@/lib/security/require-user";
import { createClient } from "@/utils/supabase/server";

export const runtime = "nodejs";

const catalog = indexJson as GrlsIndex;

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

  const items = parsed.data.q.trim()
    ? searchGrls(catalog, parsed.data.q, { limit: parsed.data.limit ?? 25 })
    : [];

  return NextResponse.json({
    source: catalog.source,
    sourceUrl: catalog.sourceUrl,
    registryUrl: catalog.registryUrl,
    revision: catalog.revision,
    createdAt: catalog.createdAt,
    count: catalog.count,
    note: GRLS_EXTRACT_NOTE,
    query: parsed.data.q,
    items,
  });
}

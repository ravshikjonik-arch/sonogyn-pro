import { NextResponse } from "next/server";
import { z } from "zod";

import { EXTRACT_ABSENT_FIELDS, EXTRACT_ABSENT_LINE, EXTRACT_GAP_SOURCE } from "@/lib/pharmacy/absent-fields";
import { guardPharmacy } from "@/lib/pharmacy/api-guard";
import { compareRegistrations } from "@/lib/pharmacy/comparison";
import { loadGrlsCatalog } from "@/lib/pharmacy/grls-catalog";
import {
  GRLS_EXTRACT_NOTE,
  searchGrls,
  searchGrlsPartition,
  suggestGrlsTradeNames,
  type GrlsHit,
  type GrlsStatus,
} from "@/lib/pharmacy/grls-search";
import { PHARMACY_ABSENT_FOR_BRAIN, pharmacyBrainCard } from "@/lib/pharmacy/pharmacy-brain";

export const runtime = "nodejs";

const QuerySchema = z.object({
  q: z.string().max(200).optional().default(""),
  limit: z.coerce.number().int().min(1).max(40).optional(),
  status: z.enum(["active", "expired", "unspecified"]).optional(),
  compareName: z.string().max(200).optional(),
});

export async function GET(request: Request) {
  const guard = await guardPharmacy(request, "pharmacy-grls");
  if (!guard.ok) return guard.response;

  const url = new URL(request.url);
  const parsed = QuerySchema.safeParse({
    q: url.searchParams.get("q") ?? "",
    limit: url.searchParams.get("limit") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    compareName: url.searchParams.get("compareName") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Запрос слишком длинный или фильтр неизвестен." }, { status: 400 });
  }

  const index = loadGrlsCatalog();
  const query = parsed.data.q.trim();
  const status = parsed.data.status as GrlsStatus | undefined;
  const items = query ? searchGrls(index, query, { limit: parsed.data.limit ?? 25, status }) : [];
  const partition = query
    ? searchGrlsPartition(index, query, { status })
    : {
        active: [],
        other: [],
        activeCount: 0,
        otherCount: 0,
        counts: { active: 0, expired: 0, unspecified: 0 },
      };
  const suggestions = query ? suggestGrlsTradeNames(index, query, { limit: 8, status }) : [];
  const withBrain = (hit: GrlsHit) => ({ ...hit, forBrain: pharmacyBrainCard(hit) });
  const compareName = parsed.data.compareName?.trim() ?? "";
  const comparison = compareName ? compareRegistrations(index, compareName) : null;

  return NextResponse.json({
    source: index.source,
    sourceUrl: index.sourceUrl,
    registryUrl: index.registryUrl,
    revision: index.revision,
    createdAt: index.createdAt,
    count: index.count,
    note: GRLS_EXTRACT_NOTE,
    query: parsed.data.q,
    status: status ?? null,
    heldLocally: ["tradeName", "registrationNumber", "registeredOn", "endsOn", "status"],
    absentLocally: PHARMACY_ABSENT_FOR_BRAIN,
    absentInExtract: EXTRACT_ABSENT_FIELDS.map((field) => ({
      ...field,
      text: EXTRACT_ABSENT_LINE,
      sourceGap: EXTRACT_GAP_SOURCE,
    })),
    items: items.map(withBrain),
    active: partition.active.map(withBrain),
    other: partition.other.map(withBrain),
    activeCount: partition.activeCount,
    otherCount: partition.otherCount,
    counts: partition.counts,
    suggestions: suggestions.map(withBrain),
    comparison,
  });
}

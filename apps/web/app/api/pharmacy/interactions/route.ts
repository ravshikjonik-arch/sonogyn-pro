import { NextResponse } from "next/server";
import { z } from "zod";

import { guardPharmacy } from "@/lib/pharmacy/api-guard";
import { loadGrlsCatalog } from "@/lib/pharmacy/grls-catalog";
import { checkDrugInteractions } from "@/lib/pharmacy/interactions";

export const runtime = "nodejs";

const BodySchema = z
  .object({
    names: z.array(z.string().trim().min(2).max(200)).min(2).max(6),
  })
  .strict();

export async function POST(request: Request) {
  const guard = await guardPharmacy(request, "pharmacy-interactions");
  if (!guard.ok) return guard.response;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Нужен список названий." }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Нужны два названия, каждое до 200 символов." }, { status: 400 });
  }

  const index = loadGrlsCatalog();
  return NextResponse.json(checkDrugInteractions(index, parsed.data.names));
}

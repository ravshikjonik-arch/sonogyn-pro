import { NextResponse } from "next/server";
import { z } from "zod";

import { guardPharmacy } from "@/lib/pharmacy/api-guard";
import { loadGrlsCatalog } from "@/lib/pharmacy/grls-catalog";
import { searchGrls } from "@/lib/pharmacy/grls-search";
import { answerPharmacist } from "@/lib/pharmacy/pharmacist";
import { colibriPharmacistConfigured, completePharmacistWithColibri } from "@/lib/pharmacy/pharmacist-colibri";

export const runtime = "nodejs";

const BodySchema = z
  .object({
    question: z.string().trim().min(2).max(500),
    registrationNumber: z.string().trim().max(80).optional(),
    tradeName: z.string().trim().max(200).optional(),
  })
  .strict();

export async function POST(request: Request) {
  const guard = await guardPharmacy(request, "pharmacy-pharmacist");
  if (!guard.ok) return guard.response;

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Нужен вопрос по удостоверению." }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Вопрос не принят. Пациентские поля не передаются." }, { status: 400 });
  }

  const index = loadGrlsCatalog();
  const needle = parsed.data.registrationNumber || parsed.data.tradeName || "";
  const hit = needle ? (searchGrls(index, needle, { limit: 1 })[0] ?? null) : null;
  const grounded = answerPharmacist({
    question: parsed.data.question,
    hit,
    sourceName: index.source,
    sourceUrl: index.sourceUrl,
    createdAt: index.createdAt,
  });

  if (!grounded.callModel || !colibriPharmacistConfigured()) {
    return NextResponse.json({ ...grounded, colibriRestatement: null });
  }

  const model = await completePharmacistWithColibri(grounded.prompt);
  return NextResponse.json({
    ...grounded,
    usedModel: model.ok,
    colibriRestatement: model.ok ? model.text : null,
  });
}

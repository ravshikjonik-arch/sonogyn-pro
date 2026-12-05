import { NextResponse } from "next/server";
import { z } from "zod";

import { guardPharmacy } from "@/lib/pharmacy/api-guard";
import { loadGrlsCatalog } from "@/lib/pharmacy/grls-catalog";
import { answerPharmacist, resolvePharmacistCertificates } from "@/lib/pharmacy/pharmacist";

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
  const resolved = resolvePharmacistCertificates(index, {
    registrationNumber: parsed.data.registrationNumber,
    tradeName: parsed.data.tradeName,
  });
  const grounded = answerPharmacist({
    question: parsed.data.question,
    hit: resolved.hit,
    candidates: resolved.candidates,
    tradeName: parsed.data.tradeName,
    sourceName: index.source,
    sourceUrl: index.sourceUrl,
    createdAt: index.createdAt,
  });

  return NextResponse.json(grounded);
}

import { NextResponse } from "next/server";
import { decideReview, type ReviewStatus } from "@repo/education-quiz";
import { z } from "zod";

import { consumeRateLimit } from "@/lib/security/rate-limit";
import { RL } from "@/lib/security/rate-limit-config";
import { requireSupabaseUserFromRequest } from "@/lib/security/require-user";
import { createClient } from "@/utils/supabase/server";

export const runtime = "nodejs";

const BodySchema = z.object({
  nextStatus: z.enum(["draft", "in_review", "approved", "retired"]),
  sourceId: z.string().max(200).optional().nullable(),
  sourceStatus: z.enum(["draft", "in_review", "approved", "retired"]).optional().nullable(),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  const auth = await requireSupabaseUserFromRequest(request, supabase);
  if (!auth.ok) return auth.response;

  const rl = await consumeRateLimit(`academy-review:${auth.userId}`, RL.academyLab.limit, RL.academyLab.windowMs);
  if (!rl.ok) {
    return NextResponse.json({ error: "Слишком много запросов." }, { status: 429 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review payload" }, { status: 400 });
  }

  const decision = decideReview({
    nextStatus: parsed.data.nextStatus as ReviewStatus,
    sourceId: parsed.data.sourceId,
    sourceStatus: parsed.data.sourceStatus,
  });
  if (!decision.ok) {
    return NextResponse.json({ ok: false, error: decision.error }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}

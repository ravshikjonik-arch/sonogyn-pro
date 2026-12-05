import { NextResponse } from "next/server";

import { consumeRateLimit } from "@/lib/security/rate-limit";
import { RL } from "@/lib/security/rate-limit-config";
import { rateLimitKeyFromRequest } from "@/lib/security/request-client";
import { requireSupabaseUserOrOpenAccess } from "@/lib/security/require-user";
import { createClient } from "@/utils/supabase/server";

export async function guardPharmacy(request: Request, bucket: string) {
  const supabase = await createClient();
  const auth = await requireSupabaseUserOrOpenAccess(request, supabase);
  const rlKey = auth.ok ? `${bucket}:${auth.userId}` : rateLimitKeyFromRequest(request, bucket);
  const rl = await consumeRateLimit(rlKey, RL.evidenceSearch.limit, RL.evidenceSearch.windowMs);
  if (!rl.ok) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Слишком много запросов." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
      ),
    };
  }
  return { ok: true as const, supabase, auth };
}

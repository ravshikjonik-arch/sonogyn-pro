import { NextResponse } from "next/server";
import { z } from "zod";

import { consumeRateLimit } from "@/lib/security/rate-limit";
import { RL } from "@/lib/security/rate-limit-config";
import { requireSupabaseUserFromRequest } from "@/lib/security/require-user";
import { createClient } from "@/utils/supabase/server";

export const runtime = "nodejs";

const StepSchema = z.object({
  stepId: z.string().min(1).max(80),
  done: z.boolean(),
});

/**
 * Прогресс маршрута врача.
 * Пока таблица learning_bookmarks не применена, ответ persistence=browser:
 * экран хранит шаги у себя и не пишет в другие таблицы.
 */
export async function GET(request: Request) {
  const supabase = await createClient();
  const auth = await requireSupabaseUserFromRequest(request, supabase);
  if (!auth.ok) return auth.response;

  const rl = await consumeRateLimit(`academy-progress:${auth.userId}`, RL.academyLab.limit, RL.academyLab.windowMs);
  if (!rl.ok) {
    return NextResponse.json({ error: "Слишком много запросов." }, { status: 429 });
  }

  const { data, error } = await supabase
    .from("learning_bookmarks")
    .select("target_id")
    .eq("user_id", auth.userId)
    .eq("target_type", "path_step");

  if (error) {
    return NextResponse.json({ persistence: "browser", doneStepIds: [] as string[] });
  }

  return NextResponse.json({
    persistence: "server",
    doneStepIds: (data ?? []).map((row) => String(row.target_id)),
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const auth = await requireSupabaseUserFromRequest(request, supabase);
  if (!auth.ok) return auth.response;

  const rl = await consumeRateLimit(`academy-progress:${auth.userId}`, RL.academyLab.limit, RL.academyLab.windowMs);
  if (!rl.ok) {
    return NextResponse.json({ error: "Слишком много запросов." }, { status: 429 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = StepSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid step" }, { status: 400 });
  }

  if (!parsed.data.done) {
    const removed = await supabase
      .from("learning_bookmarks")
      .delete()
      .eq("user_id", auth.userId)
      .eq("target_type", "path_step")
      .eq("target_id", parsed.data.stepId);
    if (removed.error) return NextResponse.json({ persistence: "browser" });
    return NextResponse.json({ persistence: "server" });
  }

  const saved = await supabase.from("learning_bookmarks").upsert(
    {
      user_id: auth.userId,
      target_type: "path_step",
      target_id: parsed.data.stepId,
    },
    { onConflict: "user_id,target_type,target_id" },
  );
  if (saved.error) return NextResponse.json({ persistence: "browser" });
  return NextResponse.json({ persistence: "server" });
}

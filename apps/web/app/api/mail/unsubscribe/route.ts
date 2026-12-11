import { NextResponse } from "next/server";
import { z } from "zod";

import { recordEmailOptOut } from "@/lib/mail/email-opt-out";
import { verifyUnsubscribeToken } from "@/lib/mail/unsubscribe-token";
import { rejectIfRateLimited } from "@/lib/security/api-rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TokenSchema = z.string().min(10).max(2000);

const BodySchema = z.object({
  token: TokenSchema,
});

async function readToken(request: Request): Promise<string | null> {
  const fromQuery = new URL(request.url).searchParams.get("token");
  if (fromQuery) {
    const parsed = TokenSchema.safeParse(fromQuery);
    if (parsed.success) return parsed.data;
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const json: unknown = await request.json().catch(() => null);
    const parsed = BodySchema.safeParse(json);
    return parsed.success ? parsed.data.token : null;
  }
  return null;
}

/** Отказ по ссылке из письма. Вход в кабинет не требуется и не отключается. */
export async function POST(request: Request) {
  const limited = await rejectIfRateLimited(request, "mail-unsubscribe", 60, 60 * 1000);
  if (limited) return limited;

  const token = await readToken(request);
  const email = token ? verifyUnsubscribeToken(token) : null;
  if (!email) {
    return NextResponse.json({ error: "Ссылка не подошла." }, { status: 400 });
  }

  const saved = await recordEmailOptOut(email);
  if (saved === "unavailable") {
    return NextResponse.json(
      { error: "Список отказов ещё не включён. Напишите на почту поддержки." },
      { status: 503 },
    );
  }
  if (saved === "failed") {
    return NextResponse.json(
      { error: "Не удалось сохранить отказ. Напишите на почту поддержки." },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true });
}

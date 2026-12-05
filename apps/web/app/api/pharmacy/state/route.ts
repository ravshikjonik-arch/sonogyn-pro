import { NextResponse } from "next/server";
import { z } from "zod";

import { guardPharmacy } from "@/lib/pharmacy/api-guard";

export const runtime = "nodejs";

const KindSchema = z.enum(["favorite", "recent"]);

const WriteSchema = z
  .object({
    registrationNumber: z.string().trim().min(3).max(80),
    kind: KindSchema,
  })
  .strict();

function missingTable(error: { message?: string; code?: string } | null): boolean {
  const message = error?.message ?? "";
  return error?.code === "42P01" || error?.code === "PGRST205" || /drug_user_state/i.test(message);
}

export async function GET(request: Request) {
  const guard = await guardPharmacy(request, "pharmacy-state");
  if (!guard.ok) return guard.response;
  if (!guard.auth.ok || guard.auth.openAccess) {
    return NextResponse.json({ error: "Избранное доступно только вошедшему врачу." }, { status: 401 });
  }

  const { data, error } = await guard.supabase
    .from("drug_user_state")
    .select("registration_number, kind, created_at")
    .order("created_at", { ascending: false })
    .limit(40);
  if (error) {
    if (missingTable(error)) {
      return NextResponse.json({ error: "Таблица избранного ещё не создана миграцией." }, { status: 503 });
    }
    return NextResponse.json({ error: "Избранное не открылось." }, { status: 500 });
  }
  return NextResponse.json({ items: data ?? [] });
}

export async function POST(request: Request) {
  const guard = await guardPharmacy(request, "pharmacy-state");
  if (!guard.ok) return guard.response;
  if (!guard.auth.ok || guard.auth.openAccess) {
    return NextResponse.json({ error: "Избранное доступно только вошедшему врачу." }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Нужен номер удостоверения." }, { status: 400 });
  }
  const parsed = WriteSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Нужен номер удостоверения." }, { status: 400 });
  }

  const { error } = await guard.supabase.from("drug_user_state").upsert(
    {
      user_id: guard.auth.userId,
      registration_number: parsed.data.registrationNumber,
      kind: parsed.data.kind,
    },
    { onConflict: "user_id,registration_number,kind" },
  );
  if (error) {
    if (missingTable(error)) {
      return NextResponse.json({ error: "Таблица избранного ещё не создана миграцией." }, { status: 503 });
    }
    return NextResponse.json({ error: "Избранное не сохранилось." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const guard = await guardPharmacy(request, "pharmacy-state");
  if (!guard.ok) return guard.response;
  if (!guard.auth.ok || guard.auth.openAccess) {
    return NextResponse.json({ error: "Избранное доступно только вошедшему врачу." }, { status: 401 });
  }

  const url = new URL(request.url);
  const parsed = WriteSchema.safeParse({
    registrationNumber: url.searchParams.get("registrationNumber") ?? "",
    kind: url.searchParams.get("kind") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Нужен номер удостоверения." }, { status: 400 });
  }

  const { error } = await guard.supabase
    .from("drug_user_state")
    .delete()
    .eq("registration_number", parsed.data.registrationNumber)
    .eq("kind", parsed.data.kind);
  if (error) {
    if (missingTable(error)) {
      return NextResponse.json({ error: "Таблица избранного ещё не создана миграцией." }, { status: 503 });
    }
    return NextResponse.json({ error: "Избранное не снялось." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}

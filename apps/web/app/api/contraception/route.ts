import { NextResponse } from "next/server";
import { z } from "zod";
import {
  mecMethods,
  mecConditions,
  mecLegend,
  mecLookup,
  pregnancyCheck,
  missedCoc,
} from "@repo/contraception-engine";

import { zodErrorResponse } from "@/lib/security/api-body-schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PostBodySchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("lookup"), conditionId: z.string().min(1) }),
  z.object({
    type: z.literal("pregnancyCheck"),
    answers: z.record(z.string(), z.boolean()),
  }),
  z.object({ type: z.literal("missedCoc"), missed: z.number().finite() }),
]);

export async function GET() {
  return NextResponse.json({
    methods: mecMethods(),
    conditions: mecConditions(),
    legend: mecLegend(),
  });
}

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "некорректный JSON" }, { status: 400 });
  }

  const parsed = PostBodySchema.safeParse(raw);
  if (!parsed.success) {
    return zodErrorResponse(parsed.error);
  }

  const body = parsed.data;

  switch (body.type) {
    case "lookup": {
      const result = mecLookup(body.conditionId);
      if (!result) {
        return NextResponse.json({ error: "состояние не найдено" }, { status: 404 });
      }
      return NextResponse.json(result);
    }
    case "pregnancyCheck":
      return NextResponse.json(pregnancyCheck(body.answers));
    case "missedCoc":
      return NextResponse.json(missedCoc(body.missed));
    default: {
      const _exhaustive: never = body;
      return NextResponse.json({ error: "неизвестный тип запроса" }, { status: 400 });
    }
  }
}
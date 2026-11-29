import { NextResponse } from "next/server";
import { z } from "zod";

import { KnowledgeBus } from "@repo/knowledge-bus";
import { lexiconKnowledgePacks, loadUltrasoundLexicon } from "@repo/knowledge-bus/lexicon";

import { excerptForReply } from "@/lib/ai/lexicon-excerpt";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const QuerySchema = z.object({
  q: z.string().min(2).max(200),
  system: z.string().max(32).optional(),
});

/** Краткая справка по термину лексикона (для «i» и внутренних подсказок). */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = QuerySchema.safeParse({
    q: searchParams.get("q") ?? "",
    system: searchParams.get("system") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_query" }, { status: 400 });
  }

  const bus = new KnowledgeBus();
  for (const pack of lexiconKnowledgePacks()) bus.registerPack(pack);

  const hits = bus.search(parsed.data.q, {
    nosology: undefined,
    topK: 3,
  });
  const filtered =
    parsed.data.system != null
      ? hits.filter((h) => h.chunk.id.includes(`-${parsed.data.system}-`))
      : hits;

  const top = filtered[0];
  if (!top) {
    return NextResponse.json({ found: false, query: parsed.data.q });
  }

  const lex = loadUltrasoundLexicon();
  return NextResponse.json({
    found: true,
    id: top.chunk.id,
    topic: top.chunk.topic,
    excerpt: excerptForReply(top.chunk.text),
    citation: top.chunk.citation,
    lexiconVersion: lex.version,
    disclaimer: lex.disclaimer ?? "Справочно. Решение за врачом.",
  });
}
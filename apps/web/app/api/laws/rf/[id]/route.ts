import { NextResponse } from "next/server";

import { RF_LAWS } from "@/app/(clinical)/tools/refs/zakony-rf/laws";
import { loadOfficialLawText } from "@/lib/laws/official-text";

export const runtime = "nodejs";
export const maxDuration = 30;
export const revalidate = 60 * 60 * 12;

type Params = { id: string };

/** Official statute text for one catalog law. The words come from pravo.gov.ru. */
export async function GET(_request: Request, context: { params: Promise<Params> }) {
  const { id } = await context.params;
  const law = RF_LAWS.find((item) => item.id === id);
  if (!law) {
    return NextResponse.json({ error: "Закон не найден" }, { status: 404 });
  }

  try {
    const text = await loadOfficialLawText(law.portalDocId);
    return NextResponse.json({
      id: law.id,
      number: law.number,
      redactionOn: text.redactionOn,
      portalStatus: text.portalStatus,
      portalNote: text.portalNote,
      html: text.html,
    });
  } catch {
    return NextResponse.json({ error: "Официальный портал сейчас не ответил" }, { status: 502 });
  }
}

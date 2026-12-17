import { NextResponse } from "next/server";
import { getGuidelineById } from "@repo/clinical-guidelines";

import { loadOfficialDzm, mosDocumentIdFromOfficialUrl } from "@/lib/guidelines/official-dzm";

export const runtime = "nodejs";
export const maxDuration = 30;
export const revalidate = 43200;

type Params = { id: string };

/** Official order text for one DZM card. The words come from the mos.ru catalog. */
export async function GET(_request: Request, context: { params: Promise<Params> }) {
  const { id } = await context.params;
  const guideline = getGuidelineById(id);
  const mosId = guideline?.shelf === "orders_dzm" ? mosDocumentIdFromOfficialUrl(guideline.officialUrl) : null;
  if (!guideline || !mosId) {
    return NextResponse.json({ error: "Приказ не найден" }, { status: 404 });
  }

  try {
    const text = await loadOfficialDzm(mosId);
    return NextResponse.json({
      id: guideline.id,
      publishedAt: text.publishedAt,
      html: text.html,
      attachments: text.attachments,
    });
  } catch {
    return NextResponse.json({ error: "Каталог сейчас не ответил" }, { status: 502 });
  }
}

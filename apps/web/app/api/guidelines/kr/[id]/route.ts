import { NextResponse } from "next/server";
import { getGuidelineById } from "@repo/clinical-guidelines";

import { loadOfficialKr, rubricatorIdFromOfficialUrl } from "@/lib/guidelines/official-kr";

export const runtime = "nodejs";
export const maxDuration = 30;
export const revalidate = 43200;

type Params = { id: string };

/** Official recommendation text for one catalog card. The words come from the Minzdrav rubricator. */
export async function GET(_request: Request, context: { params: Promise<Params> }) {
  const { id } = await context.params;
  const guideline = getGuidelineById(id);
  const rubricatorId = rubricatorIdFromOfficialUrl(guideline?.officialUrl);
  if (!guideline || !rubricatorId) {
    return NextResponse.json({ error: "Рекомендация не найдена" }, { status: 404 });
  }

  try {
    const text = await loadOfficialKr(rubricatorId);
    return NextResponse.json({
      id: guideline.id,
      rubricatorId: text.rubricatorId,
      publishDate: text.publishDate,
      portalStatus: text.portalStatus,
      sections: text.sections,
    });
  } catch {
    return NextResponse.json({ error: "Рубрикатор сейчас не ответил" }, { status: 502 });
  }
}

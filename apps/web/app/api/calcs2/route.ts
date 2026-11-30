import { NextResponse } from "next/server";
import { z } from "zod";

import {
  evaluatePul,
  evaluateVteObstetric,
  VTE_FACTORS,
  evaluateGdm,
  stageCervix,
  stageEndometrium,
  stageOvary,
  evaluatePph,
  homaIr,
  fai,
  cockroftGault,
  ckdepi2021,
  romaIndex,
} from "@repo/medical-calculations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Calcs2PostBodySchema = z.object({
  tool: z.enum([
    "pul",
    "vte",
    "gdm",
    "figoCervix",
    "figoEndometrium",
    "figoOvary",
    "pph",
    "homa",
    "fai",
    "cockroftGault",
    "ckdepi",
    "roma",
  ]),
  payload: z.record(z.string(), z.unknown()).optional(),
});

const PPH_RISK_LABELS: Array<{ id: string; label: string }> = [
  { id: "previousPph", label: "ПРК в анамнезе" },
  { id: "multiplePregnancy", label: "Многоплодие" },
  { id: "macrosomia", label: "Крупный плод" },
  { id: "polyhydramnios", label: "Многоводие" },
  { id: "chorioamnionitis", label: "Хориоамнионит" },
  { id: "preeclampsia", label: "Преэклампсия" },
  { id: "prolongedLabor", label: "Затяжные роды" },
  { id: "magnesium", label: "Терапия магнезией" },
  { id: "induction", label: "Индукция родов" },
  { id: "placentaPrevia", label: "Предлежание плаценты" },
  { id: "placentaAccreta", label: "Плацента прирастающая/врастающая" },
  { id: "coagulopathy", label: "Коагулопатия" },
  { id: "anemia", label: "Анемия" },
];

export async function GET() {
  return NextResponse.json({
    tools: [
      { id: "pul", title: "PUL: триаж беременности по β-hCG", href: "/tools/calc/ob/pul" },
      { id: "vte", title: "Риск ВТЭО беремен./послерод", href: "/tools/calc/ob/vte" },
      { id: "gdm", title: "ГСД: ОГТТ 75 г", href: "/tools/calc/ob/gdm" },
      { id: "pph", title: "ПРК: кровопотеря и протокол", href: "/tools/calc/ob/pph" },
      { id: "figo", title: "FIGO-стадирование", href: "/tools/calc/gyn/figo" },
      { id: "roma", title: "ROMA", href: "/tools/calc/gyn/roma" },
      { id: "lab", title: "HOMA-IR · FAI · ClCr · СКФ", href: "/tools/calc/gyn/lab-indices" },
    ],
    vteFactors: VTE_FACTORS,
    pphRiskLabels: PPH_RISK_LABELS,
  });
}

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный JSON" }, { status: 400 });
  }
  const parsed = Calcs2PostBodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_body", details: parsed.error.flatten() }, { status: 400 });
  }
  const { tool, payload } = parsed.data;
  const p = payload ?? {};
  try {
    switch (tool) {
      case "pul":
        return NextResponse.json(evaluatePul(p as never));
      case "vte":
        return NextResponse.json(evaluateVteObstetric(p as never));
      case "gdm":
        return NextResponse.json(evaluateGdm(p as never));
      case "figoCervix":
        return NextResponse.json(stageCervix(p as never));
      case "figoEndometrium":
        return NextResponse.json(stageEndometrium(p as never));
      case "figoOvary":
        return NextResponse.json(stageOvary(p as never));
      case "pph":
        return NextResponse.json(evaluatePph(p as never));
      case "homa":
        return NextResponse.json(homaIr(p.insulinUiuMl as number, p.glucoseMmolL as number));
      case "fai":
        return NextResponse.json(fai(p.testosteroneNmolL as number, p.shbgNmolL as number));
      case "cockroftGault":
        return NextResponse.json(cockroftGault(p as never));
      case "ckdepi":
        return NextResponse.json(ckdepi2021(p as never));
      case "roma":
        return NextResponse.json(romaIndex(p as never));
      default:
        return NextResponse.json({ error: `Неизвестный tool: ${tool}` }, { status: 400 });
    }
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Ошибка расчёта" },
      { status: 400 }
    );
  }
}

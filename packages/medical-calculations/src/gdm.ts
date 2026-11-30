/**
 * Интерпретация ОГТТ 75 г для диагностики ГСД (24–28 нед) — критерии IADPSG /
 * КР МЗ РФ «Гестационный сахарный диабет»: натощак ≥5.1 ммоль/л, 1 ч ≥10.0,
 * 2 ч ≥8.5 (достаточно одного). Гликемия натощак ≥7.0 трактуется как впервые
 * выявленный СД 2 типа. Формулировки собственные.
 * Справочная поддержка для врачей. Не является диагнозом — решение за врачом.
 */

export type GdmInput = {
  /** Гликемия натощак, ммоль/л */
  fasting?: number;
  /** Через 1 ч после нагрузки, ммоль/л (опционально) */
  h1?: number;
  /** Через 2 ч после нагрузки, ммоль/л */
  h2?: number;
  /** Срок гестации, нед (для примечания об окне скрининга) */
  gestWeek?: number;
};

export type GdmVerdict = "gdm" | "overt_dm" | "normal" | "incomplete";

export type GdmRow = {
  name: string;
  value: number | null;
  threshold: string;
  verdict: "норма" | "ГСД" | "СД" | "—" | "гипогликемия";
};

export type GdmResult = {
  verdict: GdmVerdict;
  verdictLabel: string;
  rows: GdmRow[];
  tactics: string[];
  missing: string[];
  attribution: string;
  disclaimer: string;
};

const DISCLAIMER =
  "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.";
const ATTRIBUTION =
  "Критерии IADPSG / КР МЗ РФ «Гестационный сахарный диабет»: натощак ≥5.1, 1 ч ≥10.0, 2 ч ≥8.5 ммоль/л (достаточно одного критерия). Формулировки собственные.";

function isNum(v: number | undefined): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function row(
  name: string,
  v: number | undefined,
  threshold: string,
  dCutoff: number,
  gdmCutoff: number
): GdmRow {
  if (!isNum(v)) return { name, value: null, threshold, verdict: "—" };
  if (v >= dCutoff) return { name, value: v, threshold, verdict: "СД" };
  if (v >= gdmCutoff) return { name, value: v, threshold, verdict: "ГСД" };
  return { name, value: v, threshold, verdict: "норма" };
}

export function evaluateGdm(input: GdmInput): GdmResult {
  const missing: string[] = [];
  if (!isNum(input.fasting)) missing.push("гликемия натощак, ммоль/л");
  if (!isNum(input.h2)) missing.push("гликемия через 2 ч, ммоль/л");

  const rows: GdmRow[] = [
    row("Натощак", input.fasting, "≥5.1 (СД ≥7.0)", 7.0, 5.1),
    row("Через 1 ч", input.h1, "≥10.0", 11.1, 10.0),
    row("Через 2 ч", input.h2, "≥8.5", 12.5, 8.5),
  ];

  if (missing.length > 0) {
    return {
      verdict: "incomplete",
      verdictLabel: "Данных недостаточно",
      rows,
      tactics: [
        "Не трактуйте отсутствие данных как отрицательный результат.",
        `Не хватает: ${missing.join(", ")}.`,
      ],
      missing,
      attribution: ATTRIBUTION,
      disclaimer: DISCLAIMER,
    };
  }

  const fasting = input.fasting as number;
  const h1 = input.h1;
  const h2 = input.h2 as number;
  const tactics: string[] = [];

  if (fasting >= 7.0 || (isNum(h1) && h1 >= 11.1) || h2 >= 12.5) {
    return {
      verdict: "overt_dm",
      verdictLabel: "Впервые выявленный (манифестный) СД 2 типа",
      rows,
      tactics: [
        "Направление к эндокринологу; ведение по правилам СД, а не ГСД.",
        "Контроль HbA1c, оценка состояния плода; тактика — решает врач.",
      ],
      missing: [],
      attribution: ATTRIBUTION,
      disclaimer: DISCLAIMER,
    };
  }

  const gdmPos =
    (fasting >= 5.1 && fasting < 7.0) ||
    (isNum(h1) && h1 >= 10.0 && h1 < 11.1) ||
    (h2 >= 8.5 && h2 < 12.5);

  if (gdmPos) {
    tactics.push("Диетотерапия + физическая активность; самоконтроль гликемии (СГКМ).");
    tactics.push("При недостижении целей гликемии — инсулинотерапия (решение врача).");
    tactics.push("УЗ-контроль роста плода и наблюдение по КР; повторная оценка после родов (ОГТТ 4–12 нед после родов).");
    return {
      verdict: "gdm",
      verdictLabel: "Гестационный сахарный диабет (критерий выполнен)",
      rows,
      tactics,
      missing: [],
      attribution: ATTRIBUTION,
      disclaimer: DISCLAIMER,
    };
  }

  if (fasting < 4.0) {
    rows[0] = { ...rows[0], verdict: "гипогликемия" };
    tactics.push("Гликемия натощак <4.0 ммоль/л — оценить режим питания и повторить тест; тактика — решает врач.");
  }
  tactics.push("Скрининг-окно ОГТТ 75 г — 24–28 нед (КР МЗ РФ).");
  if (isNum(input.gestWeek) && (input.gestWeek < 24 || input.gestWeek > 28)) {
    tactics.push(`Указан срок ${input.gestWeek} нед — вне рутинного окна 24–28 нед; обоснованность теста — решает врач.`);
  }

  return {
    verdict: "normal",
    verdictLabel: "Критерии ГСД не выполнены",
    rows,
    tactics,
    missing: [],
    attribution: ATTRIBUTION,
    disclaimer: DISCLAIMER,
  };
}

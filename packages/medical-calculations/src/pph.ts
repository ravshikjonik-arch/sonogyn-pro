/**
 * Первичное родовое кровотечение (ПРК, PPH): классификация по объёму кровопотери,
 * оценка риска и жёсткий триггер протокола массивного кровотечения.
 * По мотивам RCOG Green-top 52a и КР МЗ РФ (родовое кровотечение);
 * формулировки собственные.
 * Справочная поддержка для врачей. Не является диагнозом — решение за врачом.
 */

export type PphRiskFactors = {
  previousPph: boolean;
  multiplePregnancy: boolean;
  macrosomia: boolean;
  polyhydramnios: boolean;
  chorioamnionitis: boolean;
  preeclampsia: boolean;
  prolongedLabor: boolean;
  magnesium: boolean;
  induction: boolean;
  placentaPrevia: boolean;
  placentaAccreta: boolean;
  coagulopathy: boolean;
  anemia: boolean;
};

export type PphInput = {
  mode: "vaginal" | "cesarean";
  /** Оценённая кровопотеря, мл */
  eblMl: number;
  riskFactors?: Partial<PphRiskFactors>;
  /** ЧСС, уд/мин (для шокового индекса) */
  hr?: number;
  /** Систолическое АД, мм рт. ст. */
  sbp?: number;
};

export type PphSeverity = "not_pph" | "pph" | "severe" | "massive";

export type PphResult = {
  thresholdMl: number;
  severity: PphSeverity;
  severityLabel: string;
  massiveProtocol: boolean;
  shockIndex: number | null;
  siFlag: boolean;
  riskBand: "низкий" | "умеренный" | "высокий";
  riskFactors: string[];
  steps: string[];
  attribution: string;
  disclaimer: string;
};

const DISCLAIMER =
  "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.";
const ATTRIBUTION =
  "Пороги и классификация по мотивам RCOG GTG 52a и КР МЗ РФ: ПРК — кровопотеря >500 мл (влагалищные роды) / >1000 мл (кесарево) в течение 24 ч; >1000 мл — тяжёлое; ≥1500 мл — протокол массивного кровотечения. Формулировки собственные.";

const RISK_LABELS: Array<[keyof PphRiskFactors, string]> = [
  ["previousPph", "ПРК в анамнезе"],
  ["multiplePregnancy", "Многоплодие"],
  ["macrosomia", "Крупный плод"],
  ["polyhydramnios", "Многоводие"],
  ["chorioamnionitis", "Хориоамнионит"],
  ["preeclampsia", "Преэклампсия"],
  ["prolongedLabor", "Затяжные роды"],
  ["magnesium", "Терапия магнезией"],
  ["induction", "Индукция родов"],
  ["placentaPrevia", "Предлежание плаценты"],
  ["placentaAccreta", "Плацента прирастающая/врастающая"],
  ["coagulopathy", "Коагулопатия"],
  ["anemia", "Анемия"],
];

export function evaluatePph(input: PphInput): PphResult {
  const threshold = input.mode === "cesarean" ? 1000 : 500;
  const ebl = input.eblMl;

  // Тяжёлое — >1000 мл независимо от способа родоразрешения; массивное — ≥1500 мл.
  const finalSeverity: PphSeverity =
    ebl >= 1500 ? "massive" : ebl > 1000 ? "severe" : ebl > threshold ? "pph" : "not_pph";

  const severityLabel =
    finalSeverity === "massive"
      ? "Массивное родовое кровотечение"
      : finalSeverity === "severe"
        ? "Тяжёлое родовое кровотечение (>1000 мл)"
        : finalSeverity === "pph"
          ? "Родовое кровотечение (ПРК)"
          : "Критерий ПРК не выполнен";

  const massiveProtocol = ebl >= 1500;

  const riskFactors = RISK_LABELS.filter(([k]) => input.riskFactors?.[k]).map(([, l]) => l);
  const rfCount = riskFactors.length;
  const riskBand = rfCount >= 3 ? "высокий" : rfCount >= 1 ? "умеренный" : "низкий";

  let shockIndex: number | null = null;
  let siFlag = false;
  if (input.hr && input.sbp && input.sbp > 0) {
    shockIndex = Number((input.hr / input.sbp).toFixed(2));
    siFlag = shockIndex >= 0.9;
  }

  const steps: string[] = [];
  if (massiveProtocol) {
    steps.push("КРОВОПОТЕРЯ ≥1500 МЛ — АКТИВИРОВАТЬ ПРОТОКОЛ МАССИВНОГО КРОВОТЕЧЕНИЯ (команда, трансфузия, лабораторный контроль).");
  }
  if (finalSeverity !== "not_pph") {
    steps.push("Оценить тонус матки, опорожнить мочевой пузырь, наружный массаж матки; утеротоники по протоколу учреждения.");
    steps.push("Обеспечить сосудистый доступ, инфузия; контроль КЩС/гемостаза по объёму кровопотери.");
    steps.push("Устранить причину: травма / ткань / тонус / коагулопатия («4Т»); тампонада, компрессионные швы — по решению врача.");
    steps.push("Информирование анестезиолога-реаниматолога; решение о дальнейшем объёме помощи — за командой.");
  } else {
    steps.push("Критерий ПРК не выполнен, но продолжайте наблюдение и точный учёт кровопотери.");
    if (rfCount >= 3) steps.push("Высокий риск по факторам — заранее подготовить план при ПРК (утеротоники, доступ, кровь).");
  }
  if (siFlag) {
    steps.push(`Шоковый индекс ${shockIndex} ≥0.9 — признак гиповолемии; реагировать вне зависимости от учтённой кровопотери.`);
  }

  return {
    thresholdMl: threshold,
    severity: finalSeverity,
    severityLabel,
    massiveProtocol,
    shockIndex,
    siFlag,
    riskBand,
    riskFactors,
    steps,
    attribution: ATTRIBUTION,
    disclaimer: DISCLAIMER,
  };
}

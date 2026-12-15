/**
 * Estimated fetal weight (EFW) — all linear inputs in millimetres (mm).
 *
 * References (коэффициенты ниже не пересчитывались):
 * - Hadlock FP et al. Am J Obstet Gynecol. 1985;151(3):333-337. PMID 3881966.
 *   DOI 10.1016/0002-9378(85)90298-4. LOINC 11732-5 записывает уравнение на 4 параметра
 *   со ссылкой на эту статью.
 * - Hadlock FP et al. Radiology. 1984;150(2):535-540. PMID 6691115.
 *   DOI 10.1148/radiology.150.2.6691115. Предыдущая регрессия, где добавлена длина бедра.
 *   Уравнение из четырёх размеров совпадает с текстом формулы LOINC 11732-5,
 *   прочитанным 15.12.2026. PDF статьи с таблицей коэффициентов не открывался.
 * - Shepard MJ, Richards VA, Berkowitz RL, Warsof SL, Hobbins JC. An accurate formula for sonographic
 *   estimation of fetal weight. Obstet Gynecol. 1982;60(6):653-657.
 * - Warsof SL et al. The estimation of fetal weight by computer-assisted ultrasound. Am J Obstet Gynecol. 1984.
 */

export type EfwFormulaId =
  | "hadlock4_bpd_hc_ac_fl"
  | "hadlock3_hc_ac_fl"
  | "shepard_bpd"
  | "warsof_bpd";

export type EfwInput = {
  bpdMm?: number;
  hcMm?: number;
  acMm?: number;
  flMm?: number;
};

export type EfwResult = {
  grams: number;
  formula: EfwFormulaId;
  label: string;
};

/**
 * Hadlock 4-parameter (BPD, HC, AC, FL). Коэффициенты не менялись.
 * Уравнение в том виде, как его приводит LOINC 11732-5 к статье AJOG 1985.
 * log10(EFW) = 1.3596 − 0.00386(AC×FL) + 0.0064(HC) + 0.00061(BPD×AC) + 0.0424(AC) + 0.174(FL)
 * All measurements in cm internally.
 */
export function efwHadlock4(input: EfwInput): EfwResult | null {
  const { bpdMm, hcMm, acMm, flMm } = input;
  if (![bpdMm, hcMm, acMm, flMm].every((x) => typeof x === "number" && x > 0)) return null;
  const bpd = bpdMm! / 10;
  const hc = hcMm! / 10;
  const ac = acMm! / 10;
  const fl = flMm! / 10;
  const log10 =
    1.3596 -
    0.00386 * ac * fl +
    0.0064 * hc +
    0.00061 * bpd * ac +
    0.0424 * ac +
    0.174 * fl;
  return {
    grams: Math.round(10 ** log10),
    formula: "hadlock4_bpd_hc_ac_fl",
    label: "Hadlock IV (BPD-HC-AC-FL, 1985)",
  };
}

/**
 * Hadlock 3-parameter (HC, AC, FL).
 * log10(EFW) = 1.5662 − 0.01086(HC) + 0.0468(AC) + 0.171(FL) + 0.00034(HC²) − 0.00368(AC×FL)
 */
export function efwHadlock3(input: EfwInput): EfwResult | null {
  const { hcMm, acMm, flMm } = input;
  if (![hcMm, acMm, flMm].every((x) => typeof x === "number" && x > 0)) return null;
  const hc = hcMm! / 10;
  const ac = acMm! / 10;
  const fl = flMm! / 10;
  const log10 =
    1.5662 - 0.01086 * hc + 0.0468 * ac + 0.171 * fl + 0.00034 * hc * hc - 0.00368 * ac * fl;
  return {
    grams: Math.round(10 ** log10),
    formula: "hadlock3_hc_ac_fl",
    label: "Hadlock III (HC-AC-FL, 1984)",
  };
}

/**
 * Уравнение в коде при БПР 90 мм даёт около 3,4 млн г. Статью Shepard 1982 не открывал.
 * В расчёт страницы и протокола не входит.
 */
export function efwShepard(bpdMm: number): EfwResult | null {
  if (!Number.isFinite(bpdMm) || bpdMm <= 0) return null;
  const bpd = bpdMm / 10;
  const log10 = -1.7492 + 0.55 * bpd + 0.046 * bpd ** 2 - 0.000546 * bpd ** 3;
  return {
    grams: Math.round(10 ** log10),
    formula: "shepard_bpd",
    label: "Shepard (BPD, 1982)",
  };
}

/**
 * Уравнение в коде при БПР 90 мм даёт около 255 тыс. г. Статью Warsof не открывал.
 * В расчёт страницы и протокола не входит.
 */
export function efwWarsof(bpdMm: number): EfwResult | null {
  if (!Number.isFinite(bpdMm) || bpdMm <= 0) return null;
  const bpd = bpdMm / 10;
  const log10 = 1.599 + 0.144 * bpd + 0.032 * bpd ** 2 - 0.000111 * bpd ** 3;
  return {
    grams: Math.round(10 ** log10),
    formula: "warsof_bpd",
    label: "Warsof (BPD, 1984)",
  };
}

/** Hadlock4, иначе Hadlock3. Shepard и Warsof не подставляются: их граммы в коде нефизичные. */
export function estimateFetalWeight(input: EfwInput): EfwResult | null {
  const h4 = efwHadlock4(input);
  if (h4) return h4;
  const h3 = efwHadlock3(input);
  if (h3) return h3;
  return null;
}

/** All applicable formulas for comparison UI. */
export function estimateFetalWeightAll(input: EfwInput): EfwResult[] {
  const results: EfwResult[] = [];
  const h4 = efwHadlock4(input);
  if (h4) results.push(h4);
  const h3 = efwHadlock3(input);
  if (h3) results.push(h3);
  return results;
}

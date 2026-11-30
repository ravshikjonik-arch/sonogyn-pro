/**
 * ROMA (Risk of Ovarian Malignancy Algorithm) — HE4 + CA125 + менопаузальный
 * статус. Формулы производителей (по Moore RG et al., Gynecol Oncol 2009):
 * пременопауза PI = −12.531 + 2.38·ln(HE4) + 0.0626·ln(CA125);
 * постменопауза PI = −8.864 + 1.04·ln(HE4) + 0.732·ln(CA125);
 * ROMA% = e^PI / (1 + e^PI) × 100. Пороги (Roche): пременопауза 11.4%,
 * постменопауза 29.9%. Значения слегка различаются между платформами анализаторов.
 * Не заменяет ADNEX/O-RADS. Формулировки собственные.
 * Справочная поддержка для врачей. Не является диагнозом — решение за врачом.
 */

export type RomaInput = {
  /** CA125, Ед/мл */
  ca125Uml: number;
  /** HE4, пмоль/л */
  he4PmolL: number;
  premenopausal: boolean;
};

export type RomaResult = {
  pi: number;
  romaPercent: number;
  cutoffPercent: number;
  band: "низкий риск" | "высокий риск";
  note: string;
  attribution: string;
  disclaimer: string;
};

const DISCLAIMER =
  "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.";
const ATTRIBUTION =
  "ROMA: Moore RG et al., Gynecol Oncol 2009; коэффициенты производителей (Roche/Abbott). Пороги 11.4% (пременопауза) / 29.9% (постменопауза). Формулировки собственные.";

export function romaIndex(input: RomaInput): RomaResult {
  const lnHe4 = Math.log(input.he4PmolL);
  const lnCa = Math.log(input.ca125Uml);
  const pi = input.premenopausal
    ? -12.531 + 2.38 * lnHe4 + 0.0626 * lnCa
    : -8.864 + 1.04 * lnHe4 + 0.732 * lnCa;
  const roma = (Math.exp(pi) / (1 + Math.exp(pi))) * 100;
  const cutoff = input.premenopausal ? 11.4 : 29.9;
  return {
    pi: Number(pi.toFixed(3)),
    romaPercent: Number(roma.toFixed(1)),
    cutoffPercent: cutoff,
    band: roma >= cutoff ? "высокий риск" : "низкий риск",
    note: "ROMA% = e^PI/(1+e^PI)×100; PI зависит от менопаузального статуса. Коэффициенты слегка различаются между платформами анализаторов (напр., Mindray: −12.0/−8.09) — интерпретировать вместе с методом лаборатории. Не заменяет ADNEX/O-RADS: при установленном образовании первична УЗ-модель.",
    attribution: ATTRIBUTION,
    disclaimer: DISCLAIMER,
  };
}

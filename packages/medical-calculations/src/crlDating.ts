/**
 * Срок по КТР.
 *
 * Врач выбирает модель для ПДР. Остальные показываются как сверка.
 *
 * Hadlock 1992, КТР 2–120 мм, как на Voluson:
 * Hadlock FP et al. Radiology. 1992;182(2):501–505. PMID 1732970.
 * недели = exp(1.684969 + 0.315646·см − 0.049306·см² + 0.004057·см³ − 0.000120456·см⁴)
 *
 * INTERGROWTH-21st, только 15–95 мм:
 * Papageorghiou AT et al. Ultrasound Obstet Gynecol. 2014;44(6):641–648.
 * DOI 10.1002/uog.13448. Таблица 3 той же статьи.
 * дни = 40.9041 + 3.21585 × √(КТР мм) + 0.348956 × КТР мм
 * SD = 2.39102 + 0.0193474 × КТР мм
 *
 * Сверка, не для ПДР — уравнение BMUS/FMF, 5–84 мм:
 * дни = 8.052 × √(КТР × 1.037) + 23.73
 * Loughna P et al. Ultrasound. 2009;17(3):161–167.
 *
 * Сверка, не основной срок — таблица Медведева 1.2, только внутри её границ.
 * За границей таблицы запасная формула не подставляется.
 */

import crlMedvedev12 from "./data/crl-medvedev-12-p50.json";
import { splitGaDays } from "./gestationalAge";

const MEDVEDEV_POINTS = crlMedvedev12.points as [number, number][];

export const HADLOCK_CRL_MIN_MM = 2;
export const HADLOCK_CRL_MAX_MM = 120;
export const INTERGROWTH_CRL_MIN_MM = 15;
export const INTERGROWTH_CRL_MAX_MM = 95;
export const BMUS_CRL_MIN_MM = 5;
export const BMUS_CRL_MAX_MM = 84;

export const CRL_DATING_MODEL_STORAGE_KEY = "sonogyn-crl-dating-model";

export const CRL_DATING_CITATION = {
  hadlock: "Hadlock FP et al. Radiology. 1992;182(2):501–505. PMID 1732970",
  intergrowth:
    "Papageorghiou AT et al. Ultrasound Obstet Gynecol. 2014;44(6):641–648. DOI 10.1002/uog.13448",
  bmus: "Loughna P et al. Ultrasound. 2009;17(3):161–167. Уравнение Robinson & Fleming с множителем 1.037",
  medvedev: "Таблица Медведева 1.2, 50-й перцентиль. Полной библиографии в коде нет",
} as const;

export type CrlDatingModel = "hadlock1992" | "intergrowth" | "bmus";

export const CRL_DATING_MODELS: { id: CrlDatingModel; label: string; detail: string }[] = [
  { id: "hadlock1992", label: "Hadlock 1992", detail: "2–120 мм, как на Voluson" },
  { id: "intergrowth", label: "INTERGROWTH-21st", detail: "15–95 мм" },
  { id: "bmus", label: "Robinson/BMUS", detail: "5–84 мм" },
];

export function readCrlDatingModel(value: string | null | undefined): CrlDatingModel {
  if (value === "hadlock1992" || value === "intergrowth" || value === "bmus") return value;
  return "hadlock1992";
}

export function crlDatingModelLabel(model: CrlDatingModel): string {
  return CRL_DATING_MODELS.find((item) => item.id === model)?.label ?? "Hadlock 1992";
}

export type CrlGaPoint = {
  exactDays: number;
  roundedDays: number;
};

export type CrlDatingAssessment = {
  crlMm: number;
  hadlock: CrlGaPoint | null;
  intergrowth: (CrlGaPoint & { sdDays: number }) | null;
  bmus: CrlGaPoint | null;
  medvedevRoundedDays: number | null;
};

function roundDays(exactDays: number): number {
  return Math.round(exactDays);
}

function weeksPhrase(roundedDays: number): string {
  const { weeks, days } = splitGaDays(roundedDays);
  return `${weeks} нед. ${days} дн. (${roundedDays} дн.)`;
}

function sdPhrase(sdDays: number): string {
  return sdDays.toFixed(1).replace(".", ",");
}

/** Hadlock 1992. КТР в мм, внутри формулы переводится в см. Вне 2–120 мм — null. */
export function hadlockGaFromCrlMm(crlMm: number): CrlGaPoint | null {
  if (!Number.isFinite(crlMm) || crlMm < HADLOCK_CRL_MIN_MM || crlMm > HADLOCK_CRL_MAX_MM) return null;
  const crlCm = crlMm / 10;
  const logWeeks =
    1.684969 +
    0.315646 * crlCm -
    0.049306 * crlCm ** 2 +
    0.004057 * crlCm ** 3 -
    0.000120456 * crlCm ** 4;
  const exactDays = Math.exp(logWeeks) * 7;
  return { exactDays, roundedDays: roundDays(exactDays) };
}

/** INTERGROWTH-21st. Вне 15–95 мм — null, без экстраполяции. */
export function intergrowthGaFromCrlMm(crlMm: number): (CrlGaPoint & { sdDays: number }) | null {
  if (!Number.isFinite(crlMm) || crlMm < INTERGROWTH_CRL_MIN_MM || crlMm > INTERGROWTH_CRL_MAX_MM) {
    return null;
  }
  const exactDays = 40.9041 + 3.21585 * Math.sqrt(crlMm) + 0.348956 * crlMm;
  const sdDays = 2.39102 + 0.0193474 * crlMm;
  return { exactDays, roundedDays: roundDays(exactDays), sdDays };
}

/** BMUS/FMF. Вне 5–84 мм — null. */
export function bmusGaFromCrlMm(crlMm: number): CrlGaPoint | null {
  if (!Number.isFinite(crlMm) || crlMm < BMUS_CRL_MIN_MM || crlMm > BMUS_CRL_MAX_MM) {
    return null;
  }
  const exactDays = 8.052 * Math.sqrt(crlMm * 1.037) + 23.73;
  return { exactDays, roundedDays: roundDays(exactDays) };
}

function medvedevRoundedDays(crlMm: number): number | null {
  if (!Number.isFinite(crlMm) || crlMm < crlMedvedev12.minCrl || crlMm > crlMedvedev12.maxCrl) {
    return null;
  }
  for (let i = 0; i < MEDVEDEV_POINTS.length - 1; i++) {
    const [x0, y0] = MEDVEDEV_POINTS[i];
    const [x1, y1] = MEDVEDEV_POINTS[i + 1];
    if (crlMm >= x0 && crlMm <= x1) {
      const t = (crlMm - x0) / (x1 - x0);
      return Math.round(y0 + t * (y1 - y0));
    }
  }
  return null;
}

/** null только если КТР не число или не больше нуля. */
export function assessCrlDating(crlMm: number): CrlDatingAssessment | null {
  if (!Number.isFinite(crlMm) || crlMm <= 0) return null;
  return {
    crlMm,
    hadlock: hadlockGaFromCrlMm(crlMm),
    intergrowth: intergrowthGaFromCrlMm(crlMm),
    bmus: bmusGaFromCrlMm(crlMm),
    medvedevRoundedDays: medvedevRoundedDays(crlMm),
  };
}

export function crlPointForModel(assessment: CrlDatingAssessment, model: CrlDatingModel): CrlGaPoint | null {
  if (model === "hadlock1992") return assessment.hadlock;
  if (model === "intergrowth") return assessment.intergrowth;
  return assessment.bmus;
}

/** Текст выбранной модели и сверок. ПДР ставит только выбранная модель. */
export function describeCrlDating(
  assessment: CrlDatingAssessment,
  model: CrlDatingModel = "hadlock1992",
): string[] {
  const lines: string[] = [];
  const selected = crlPointForModel(assessment, model);
  const label = crlDatingModelLabel(model);
  if (!selected) {
    lines.push(`${label} для этого КТР не считается. ПДР по выбранной модели не ставится.`);
  } else if (model === "intergrowth" && assessment.intergrowth) {
    lines.push(
      `Выбранный срок: ${label}, ${weeksPhrase(selected.roundedDays)}. SD ±${sdPhrase(assessment.intergrowth.sdDays)} дн.`,
    );
    lines.push(CRL_DATING_CITATION.intergrowth);
  } else if (model === "hadlock1992") {
    lines.push(`Выбранный срок: ${label}, ${weeksPhrase(selected.roundedDays)}.`);
    lines.push(`Разброс около ±8% срока (2 SD). ${CRL_DATING_CITATION.hadlock}`);
  } else {
    lines.push(`Выбранный срок: ${label}, ${weeksPhrase(selected.roundedDays)}.`);
    lines.push(CRL_DATING_CITATION.bmus);
  }
  for (const other of CRL_DATING_MODELS) {
    if (other.id === model) continue;
    const point = crlPointForModel(assessment, other.id);
    if (!point) continue;
    lines.push(`Сверка ${other.label}: ${weeksPhrase(point.roundedDays)}. Для ПДР не используется.`);
  }
  if (assessment.medvedevRoundedDays != null) {
    lines.push(
      `Сверка, таблица Медведева: ${weeksPhrase(assessment.medvedevRoundedDays)}. Не выбор для ПДР.`,
    );
  }
  lines.push("Справочно, не диагноз. Решение остаётся за лечащим врачом.");
  return lines;
}

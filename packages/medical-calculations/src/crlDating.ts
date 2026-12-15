/**
 * Срок по КТР.
 *
 * Основная модель — INTERGROWTH-21st, только 15–95 мм:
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

export const INTERGROWTH_CRL_MIN_MM = 15;
export const INTERGROWTH_CRL_MAX_MM = 95;
export const BMUS_CRL_MIN_MM = 5;
export const BMUS_CRL_MAX_MM = 84;

export const CRL_DATING_CITATION = {
  intergrowth:
    "Papageorghiou AT et al. Ultrasound Obstet Gynecol. 2014;44(6):641–648. DOI 10.1002/uog.13448",
  bmus: "Loughna P et al. Ultrasound. 2009;17(3):161–167. Уравнение Robinson & Fleming с множителем 1.037",
  medvedev: "Таблица Медведева 1.2, 50-й перцентиль. Полной библиографии в коде нет",
} as const;

export type CrlGaPoint = {
  exactDays: number;
  roundedDays: number;
};

export type CrlDatingAssessment = {
  crlMm: number;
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
    intergrowth: intergrowthGaFromCrlMm(crlMm),
    bmus: bmusGaFromCrlMm(crlMm),
    medvedevRoundedDays: medvedevRoundedDays(crlMm),
  };
}

/** Текст сверки. ПДР сюда не входит: её ставит только округлённый срок INTERGROWTH. */
export function describeCrlDating(assessment: CrlDatingAssessment): string[] {
  const lines: string[] = [];
  const ig = assessment.intergrowth;
  if (ig) {
    lines.push(
      `Основной срок: INTERGROWTH-21st, ${weeksPhrase(ig.roundedDays)}. SD ±${sdPhrase(ig.sdDays)} дн.`,
    );
    lines.push(CRL_DATING_CITATION.intergrowth);
  } else {
    lines.push(
      "INTERGROWTH-21st не применяется: допустимый КТР 15–95 мм. Основной срок и ПДР не ставятся.",
    );
  }
  if (assessment.bmus) {
    lines.push(
      `Сверка Robinson/BMUS: ${weeksPhrase(assessment.bmus.roundedDays)}. Для ПДР не используется.`,
    );
  }
  if (assessment.medvedevRoundedDays != null) {
    lines.push(
      `Сверка, таблица Медведева: ${weeksPhrase(assessment.medvedevRoundedDays)}. Не основной срок.`,
    );
  }
  lines.push("Справочно, не диагноз. Решение остаётся за лечащим врачом.");
  return lines;
}

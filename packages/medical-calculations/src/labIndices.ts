/**
 * Лабораторные индексы: HOMA-IR, FAI, клиренс креатинина (Cockcroft-Gault),
 * СКФ CKD-EPI 2021 (race-free). Публичные формулы; референсные ориентиры —
 * с оговоркой «уточнять по референсам лаборатории». Формулировки собственные.
 * Справочная поддержка для врачей. Не является диагнозом — решение за врачом.
 */

export type HomResult = {
  value: number;
  band: "норма" | "инсулинорезистентность вероятна";
  note: string;
  disclaimer: string;
};

export function homaIr(insulinUiuMl: number, glucoseMmolL: number): HomResult {
  const value = (insulinUiuMl * glucoseMmolL) / 22.5;
  const band = value >= 2.7 ? "инсулинорезистентность вероятна" : "норма";
  return {
    value: Number(value.toFixed(2)),
    band,
    note: "HOMA-IR = инсулин (мкЕд/мл) × глюкоза (ммоль/л) / 22.5. Ориентир <2.7; интерпретация — вместе с клиникой и референсами лаборатории.",
    disclaimer: "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.",
  };
}

export type FaiResult = {
  value: number;
  band: "норма" | "гиперандрогения вероятна";
  note: string;
  disclaimer: string;
};

export function fai(testosteroneNmolL: number, shbgNmolL: number): FaiResult {
  const value = (testosteroneNmolL / shbgNmolL) * 100;
  const band = value >= 4.5 ? "гиперандрогения вероятна" : "норма";
  return {
    value: Number(value.toFixed(1)),
    band,
    note: "FAI = тестостерон (нмоль/л) / ССГ (нмоль/л) × 100. Ориентир для женщин <4–5 (варьирует по лабораториям); контекст СПКЯ — клинический.",
    disclaimer: "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.",
  };
}

export type CockcroftInput = {
  age: number;
  weightKg: number;
  /** Креатинин, мкмоль/л ИЛИ mg/dL */
  scrUmolL?: number;
  scrMgDl?: number;
  female?: boolean;
};

export type CockcroftResult = {
  clCrMlMin: number;
  band: string;
  note: string;
  disclaimer: string;
};

export function cockroftGault(input: CockcroftInput): CockcroftResult {
  const scr =
    input.scrMgDl != null
      ? input.scrMgDl
      : input.scrUmolL != null
        ? input.scrUmolL / 88.4
        : NaN;
  const raw = ((140 - input.age) * input.weightKg) / (72 * scr);
  const value = input.female ? raw * 0.85 : raw;
  const v = Math.round(value * 10) / 10;
  const band =
    v >= 60
      ? "≥60 мл/мин — стандартное дозирование (уточнять по препарату)"
      : v >= 30
        ? "30–59 мл/мин — умеренное снижение, дозирование по инструкции"
        : v >= 15
          ? "15–29 мл/мин — выраженное снижение"
          : "<15 мл/мин — тяжёлая ХБП";
  return {
    clCrMlMin: v,
    band,
    note: "Cockcroft-Gault: ClCr = (140 − возраст) × масса / (72 × креатинин [мг/дл]) × 0.85 у женщин. Креатинин в мкмоль/л пересчитывается автоматически (÷88.4).",
    disclaimer: "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.",
  };
}

export type CkdepiInput = {
  age: number;
  female?: boolean;
  scrUmolL?: number;
  scrMgDl?: number;
};

export type CkdepiResult = {
  eGfrMlMin173: number;
  stage: "G1" | "G2" | "G3a" | "G3b" | "G4" | "G5";
  note: string;
  disclaimer: string;
};

export function ckdepi2021(input: CkdepiInput): CkdepiResult {
  const scr = input.scrMgDl != null ? input.scrMgDl : input.scrUmolL != null ? input.scrUmolL / 88.4 : NaN;
  const female = Boolean(input.female);
  const kappa = female ? 0.7 : 0.9;
  const alpha = female ? -0.241 : -0.302;
  const ratio = scr / kappa;
  const value =
    142 *
    Math.pow(Math.min(ratio, 1), alpha) *
    Math.pow(Math.max(ratio, 1), -1.2) *
    Math.pow(0.9938, input.age) *
    (female ? 1.012 : 1);
  const v = Math.round(value);
  const stage =
    v >= 90 ? "G1" : v >= 60 ? "G2" : v >= 45 ? "G3a" : v >= 30 ? "G3b" : v >= 15 ? "G4" : "G5";
  return {
    eGfrMlMin173: v,
    stage,
    note: "CKD-EPI 2021 (race-free, Inker LA et al., NEJM 2021): 142 × min(Scr/κ,1)^α × max(Scr/κ,1)^−1.200 × 0.9938^возраст × 1.012 (женщины); Scr в мг/дл. Стадии KDIGO G1–G5.",
    disclaimer: "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.",
  };
}

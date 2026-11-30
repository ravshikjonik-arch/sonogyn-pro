/**
 * Триаж беременности неуточнённой локализации (PUL, pregnancy of unknown location).
 * Качественный контур по порогам динамики β-hCG и прогестерона — по мотивам
 * NICE NG126 (Ectopic pregnancy and miscarriage) и моделей M4/M6
 * (Van Calster B, Kirk E и др., Ultrasound Obstet Gynecol); формулировки собственные.
 * Вероятностные модели M4/M6 не воспроизводятся — только пороговая интерпретация.
 * Справочная поддержка для врачей. Не является диагнозом — решение за врачом.
 */

export type PulInput = {
  /** β-hCG при первом заборе, МЕ/л */
  hcg0: number;
  /** β-hCG через 48 ч, МЕ/л */
  hcg48: number;
  /** Прогестерон, нг/мл (опционально) */
  progesteroneNgMl?: number;
};

export type PulCategory =
  | "likely_viable" // вероятна развивающаяся маточная беременность
  | "likely_failing" // вероятен регресс (локализация не установлена)
  | "ectopic_concern" // высокая настороженность по эктопической
  | "incomplete"; // данных недостаточно

export type PulResult = {
  ratio: number | null;
  ratioLabel: string;
  category: PulCategory;
  headline: string;
  actions: string[];
  flags: string[];
  missing: string[];
  attribution: string;
  disclaimer: string;
};

const DISCLAIMER =
  "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.";
const ATTRIBUTION =
  "Качественный триаж по порогам: по мотивам NICE NG126 и моделей M4/M6 (Van Calster, Kirk; UOG). Формулировки собственные.";

function isNum(v: number | undefined): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

export function evaluatePul(input: PulInput): PulResult {
  const missing: string[] = [];
  if (!isNum(input.hcg0) || input.hcg0 <= 0) missing.push("β-hCG (0 ч), МЕ/л");
  if (!isNum(input.hcg48) || input.hcg48 <= 0) missing.push("β-hCG (48 ч), МЕ/л");
  if (missing.length > 0) {
    return {
      ratio: null,
      ratioLabel: "—",
      category: "incomplete",
      headline: "Данных недостаточно для триажа",
      actions: [
        "Не трактуйте отсутствие данных как отрицательный результат.",
        `Не хватает: ${missing.join(", ")}.`,
        "До завершения пары β-hCG (0 и 48 ч) — наблюдение и повторные измерения по протоколу.",
      ],
      flags: [],
      missing,
      attribution: ATTRIBUTION,
      disclaimer: DISCLAIMER,
    };
  }

  const ratio = input.hcg48 / input.hcg0;
  const flags: string[] = [];
  let category: PulCategory;
  let headline: string;
  const actions: string[] = [];

  if (ratio >= 1.66) {
    category = "likely_viable";
    headline = "Вероятна развивающаяся маточная беременность";
    actions.push("Контрольное ТВУЗИ для подтверждения маточной локализации.");
    actions.push("β-hCG в динамике до визуализации плодного яйца.");
  } else if (ratio < 0.5) {
    category = "likely_failing";
    headline = "Вероятен регрессирующий вариант беременности (локализация не установлена)";
    actions.push("Повтор β-hCG и ТВУЗИ; исключить эктопическую беременность и неразвивающуюся маточную.");
    actions.push("При снижении β-hCG — наблюдение до отрицательного уровня или ясной локализации.");
  } else {
    category = "ectopic_concern";
    headline = "Высокая настороженность по эктопической беременности";
    actions.push("Срочное ТВУЗИ (оценка придатков, свободной жидкости).");
    actions.push("Консультация акушера-гинеколога; при боли/кровотечении/нестабильности — экстренно.");
  }

  if (input.hcg0 >= 2000 && category !== "likely_viable") {
    flags.push(
      "β-hCG ≥2000 МЕ/л без визуализации плодного яйца в матке — сильный аргумент за эктопическую локализацию."
    );
    actions.push("Экстренная оценка у гинеколога — дискриминационный уровень превышен.");
  }

  if (isNum(input.progesteroneNgMl)) {
    if (input.progesteroneNgMl < 5) {
      flags.push("Прогестерон <5 нг/мл — вероятна невизнеспособная беременность любой локализации.");
      actions.push("Учитывать низкий прогестерон при планировании наблюдения.");
    } else if (input.progesteroneNgMl > 25) {
      flags.push("Прогестерон >25 нг/мл — вероятна живая маточная беременность.");
    } else {
      flags.push("Прогестерон в серой зоне (5–25 нг/мл) — не позволяет определить исход.");
    }
  }

  actions.push("Пациентка информирована: при боли, кровотечении, головокружении — немедленно в стационар.");

  const ratioLabel =
    category === "incomplete"
      ? "—"
      : `×${ratio.toFixed(2)} (интервал 0/48 ч: рост ≥1.66 / падение <0.5)`;

  return {
    ratio: Number(ratio.toFixed(3)),
    ratioLabel,
    category,
    headline,
    actions,
    flags,
    missing: [],
    attribution: ATTRIBUTION,
    disclaimer: DISCLAIMER,
  };
}

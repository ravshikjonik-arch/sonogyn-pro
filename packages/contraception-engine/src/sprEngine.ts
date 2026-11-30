/**
 * sprEngine.ts — SPR-движки (Selected Practice Recommendations, по мотивам):
 * 1) чеклист «достоверно беременность исключена»;
 * 2) алгоритм действий при пропущенных КОК.
 * Детерминированные чеклисты — расчёты не делегируются LLM (решение за врачом).
 */

export interface SprCriterion {
  id: string;
  text: string;
}

export interface PregnancyCheckResult {
  excluded: boolean;
  matchedCriteria: string[];
  criteria: SprCriterion[];
  attribution: string;
  disclaimer: string;
}

const PREG_CRITERIA: SprCriterion[] = [
  { id: "c1", text: "Нормальная менструация началась в течение последних 7 дней" },
  { id: "c2", text: "Половых контактов не было после начала последней нормальной менструации" },
  { id: "c3", text: "После родов прошло менее 4 недель" },
  {
    id: "c4",
    text: "Последние 6 месяцев — исключительно грудное вскармливание с полной аменореей, роды менее 6 месяцев назад",
  },
  { id: "c5", text: "После аборта/выкидыша прошло менее 7 дней" },
  { id: "c6", text: "В пременопаузе с полной аменореей ≥6 месяцев (беременность ранее исключалась тестом)" },
];

/** Чеклист: хотя бы один ответ «да» → беременность достоверно исключена (по мотивам SPR/ВОЗ). */
export function pregnancyCheck(
  answers: Record<string, boolean> | boolean[],
): PregnancyCheckResult {
  const bool = (id: string, idx: number): boolean => {
    if (Array.isArray(answers)) return answers[idx] === true;
    return answers[id] === true;
  };
  const matched: string[] = [];
  PREG_CRITERIA.forEach((c, i) => {
    if (bool(c.id, i)) matched.push(c.id);
  });
  return {
    excluded: matched.length > 0,
    matchedCriteria: matched,
    criteria: PREG_CRITERIA,
    attribution: "SonoGyn Pro · SPR-чеклист (по мотивам ВОЗ/CDC SPR, 2024)",
    disclaimer: "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.",
  };
}

export interface MissedCocResult {
  missed: number;
  steps: string[];
  backupDays: number;
  considerEc: boolean;
  attribution: string;
  disclaimer: string;
}

/** Действия при пропущенных комбинированных оральных контрацептивах (по мотивам SPR). */
export function missedCoc(missed: number): MissedCocResult {
  const attribution = "SonoGyn Pro · SPR-алгоритм пропущенных КОК (по мотивам ВОЗ/CDC SPR, 2024)";
  const disclaimer = "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.";
  const n = Number.isFinite(missed) ? Math.max(0, Math.floor(missed)) : 0;
  if (n === 0) {
    return {
      missed: n,
      steps: ["Пропусков нет: приём по обычной схеме."],
      backupDays: 0,
      considerEc: false,
      attribution,
      disclaimer,
    };
  }
  if (n === 1) {
    return {
      missed: n,
      steps: [
        "Принять пропущенную таблетку как можно скорее.",
        "Следующую таблетку принять в обычное время (возможен приём двух таблеток в один день).",
        "Далее продолжать упаковку по обычной схеме; дополнительная барьерная защита не требуется.",
      ],
      backupDays: 0,
      considerEc: false,
      attribution,
      disclaimer,
    };
  }
  return {
    missed: n,
    steps: [
      "Принять самую свежую из пропущенных таблеток как можно скорее; более ранние пропущенные — пропустить.",
      "Продолжать приём из текущей упаковки в обычное время.",
      "Использовать барьерную контрацепцию (или воздержание) следующие 7 дней.",
      "Если пропуски пришлись на первую неделю приёма и был половой контакт — рассмотреть экстренную контрацепцию.",
      "Если до конца упаковки осталось ≤4 активных таблеток — законченную упаковку не прерывать: начать новую без 7-дневного перерыва.",
    ],
    backupDays: 7,
    considerEc: true,
    attribution,
    disclaimer,
  };
}

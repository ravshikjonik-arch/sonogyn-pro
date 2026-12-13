import { result } from "./result.js";

export const ACOG_VERSION =
  "ACOG Clinical Practice Guideline No. 10, октябрь 2025. Трёхступенчатая система — Box 1, определения — Table 1. Опирается на отчёт NICHD 2008.";

function num(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function variabilityClassFromBpm(bpm) {
  if (bpm === 0) return "absent";
  if (bpm > 0 && bpm <= 5) return "minimal";
  if (bpm >= 6 && bpm <= 25) return "moderate";
  if (bpm > 25) return "marked";
  return null;
}

export function classifyAcog(input) {
  const missing = [];
  const explanations = [];
  const warnings = [
    "Тактику родов программа не назначает. Категория II не сводится к оценке «можно не смотреть» или «нужно родоразрешать».",
  ];

  const baseline = num(input.baselineBpm);
  if (input.baselineUndeterminable === true || baseline == null) {
    missing.push("Базальная частота, уд/мин.");
  }

  let variability = input.variabilityClass ?? null;
  const variabilityBpm = num(input.variabilityBpm);
  if (variability == null && variabilityBpm != null) {
    variability = variabilityClassFromBpm(variabilityBpm);
    explanations.push(
      `Вариабельность ${variabilityBpm} уд/мин по Table 1 ACOG читается как «${variabilityLabel(variability)}». Пять и меньше ударов — минимальная, от 6 до 25 — умеренная. В NICE пятёрка ещё входит в белый диапазон 5–25. Здесь выбран ACOG, поэтому берётся его шкала.`,
    );
  }
  if (input.sinusoidal !== true && variability == null) {
    missing.push("Вариабельность: отсутствует, минимальная, умеренная или повышенная.");
  }

  const type = input.decelerationType;
  if (type == null && input.sinusoidal !== true) {
    missing.push("Тип децелераций.");
  }

  let recurrentLate = input.recurrentLate === true;
  let recurrentVariable = input.recurrentVariable === true;
  let latePresent = type === "late" || recurrentLate;
  let variablePresent = type === "variable" || recurrentVariable;
  const prolongedMin = num(input.prolongedDecelerationMin);
  const prolongedPresent = type === "prolonged" || (prolongedMin != null && prolongedMin >= 2 && prolongedMin < 10);

  if (type === "late" && input.decelerationsRepetitive == null && input.recurrentLate == null) {
    missing.push(
      "Поздние децелерации повторные? Для категории III нужны именно повторные поздние при отсутствующей вариабельности.",
    );
  } else if (type === "late" && input.decelerationsRepetitive === true) {
    recurrentLate = true;
    latePresent = true;
  }

  if (type === "variable" && input.decelerationsRepetitive == null && input.recurrentVariable == null) {
    missing.push(
      "Вариабельные децелерации повторные? Для категории III нужны именно повторные вариабельные при отсутствующей вариабельности.",
    );
  } else if (type === "variable" && input.decelerationsRepetitive === true) {
    recurrentVariable = true;
    variablePresent = true;
  }

  if (prolongedMin != null && prolongedMin >= 10) {
    warnings.push(
      "Снижение длится 10 минут или дольше. По Table 1 это уже смена базальной частоты, а не пролонгированная децелерация. Введите новую базу отдельно.",
    );
  }

  if (missing.length > 0 && input.sinusoidal !== true) {
    return result({
      status: "INSUFFICIENT_DATA",
      protocol: "ACOG_CPG_10",
      protocolVersion: ACOG_VERSION,
      explanations,
      warnings: [...warnings, ...missing.map((item) => `Не хватает: ${item}`)],
      limitations: ["ACOG CPG No. 10 относится к мониторингу в родах."],
    });
  }

  const bradycardia = baseline != null && baseline < 110;
  const tachycardia = baseline != null && baseline > 160;
  const absent = variability === "absent";
  const moderate = variability === "moderate";
  const sinusoidal = input.sinusoidal === true;

  const categoryIII =
    sinusoidal || (absent && (recurrentLate || recurrentVariable || bradycardia));

  const categoryI =
    !categoryIII &&
    baseline != null &&
    baseline >= 110 &&
    baseline <= 160 &&
    moderate &&
    !latePresent &&
    !variablePresent &&
    !prolongedPresent &&
    !sinusoidal;

  const reasons = [];
  if (sinusoidal) {
    reasons.push("Синусоидальный ритм: категория III, Box 1.");
  }
  if (absent && recurrentLate) {
    reasons.push("Вариабельность отсутствует и есть повторные поздние децелерации: категория III, Box 1.");
  }
  if (absent && recurrentVariable) {
    reasons.push("Вариабельность отсутствует и есть повторные вариабельные децелерации: категория III, Box 1.");
  }
  if (absent && bradycardia) {
    reasons.push("Вариабельность отсутствует и базальная частота ниже 110 уд/мин: категория III, Box 1.");
  }
  if (categoryI) {
    reasons.push(
      "Категория I: база 110–160, вариабельность умеренная, поздних и вариабельных децелераций нет. Ранние децелерации и акцелерации по Box 1 могут быть или не быть.",
    );
  }
  if (!categoryI && !categoryIII) {
    if (tachycardia) reasons.push("Тахикардия, база выше 160 уд/мин: пример категории II, Box 1.");
    if (bradycardia && !absent) {
      reasons.push("Брадикардия ниже 110 уд/мин без отсутствующей вариабельности: пример категории II, не категория III.");
    }
    if (variability === "minimal") reasons.push("Минимальная вариабельность: пример категории II, Box 1.");
    if (variability === "marked") reasons.push("Повышенная вариабельность, размах больше 25 уд/мин: пример категории II, Box 1.");
    if (absent && !recurrentLate && !recurrentVariable && !bradycardia) {
      reasons.push(
        "Вариабельность отсутствует, но нет повторных поздних, повторных вариабельных децелераций и брадикардии. Box 1 относит это к категории II, не к III.",
      );
    }
    if (latePresent && !recurrentLate) {
      reasons.push("Поздние децелерации есть, но они не отмечены как повторные. Для категории III нужны повторные. Для категории I поздние должны отсутствовать. Остаётся категория II.");
    }
    if (recurrentLate && !absent) {
      reasons.push(
        "Повторные поздние децелерации при вариабельности, которая не отсутствует: пример категории II. До категории III не хватает отсутствующей вариабельности.",
      );
    }
    if (variablePresent && !recurrentVariable) {
      reasons.push("Вариабельные децелерации есть и не отмечены как повторные. Категория I исключена. Категория III требует повторных вариабельных при отсутствующей вариабельности.");
    }
    if (recurrentVariable && !absent) {
      reasons.push(
        "Повторные вариабельные децелерации при сохранной, не отсутствующей вариабельности: пример категории II.",
      );
    }
    if (prolongedPresent) {
      reasons.push(
        "Пролонгированная децелерация от 2 минут и короче 10: пример категории II, Box 1. Сама по себе она не делает категорию III.",
      );
    }
    if (type === "early") {
      reasons.push("Ранние децелерации для категории I допустимы. Класс определяют остальные признаки.");
    }
    if (reasons.length === 0) {
      reasons.push(
        "Запись не собрала все условия категории I и не собрала условия категории III. По Box 1 это категория II.",
      );
    }
  }

  explanations.push(...reasons);
  if (input.accelerationsPresent === false) {
    explanations.push(
      "Акцелераций нет. Для категории I Box 1 прямо допускает их отсутствие. Отсутствие акцелераций после стимуляции плода в примерах категории II — отдельный признак, здесь стимуляция не оценивалась.",
    );
  }

  const classification = categoryIII ? "III" : categoryI ? "I" : "II";
  const classificationLabel = categoryIII
    ? "Категория III"
    : categoryI
      ? "Категория I"
      : "Категория II";

  return result({
    status: "READY",
    protocol: "ACOG_CPG_10",
    protocolVersion: ACOG_VERSION,
    classification,
    classificationLabel,
    features: [
      {
        id: "baseline",
        label: "Базальная частота",
        level: bradycardia ? "bradycardia" : tachycardia ? "tachycardia" : "normal",
      },
      { id: "variability", label: "Вариабельность", level: variability },
      {
        id: "decelerations",
        label: "Децелерации",
        level: sinusoidal ? "sinusoidal" : type ?? "none",
      },
    ],
    explanations,
    warnings,
    limitations: [
      "Категория описывает кривую на момент осмотра. Она не заменяет осмотр и не выбирает способ родоразрешения.",
      "ACOG CPG No. 10 написан для родов, не для антенатальной КТГ.",
    ],
  });
}

function variabilityLabel(value) {
  if (value === "absent") return "отсутствует";
  if (value === "minimal") return "минимальная";
  if (value === "moderate") return "умеренная";
  if (value === "marked") return "повышенная";
  return "не определена";
}

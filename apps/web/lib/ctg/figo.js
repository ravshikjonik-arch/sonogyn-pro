import { result } from "./result.js";

export const FIGO_VERSION =
  "FIGO consensus guidelines on intrapartum fetal monitoring: Cardiotocography, 2015. Ayres-de-Campos и соавт. Таблица 1.";

function num(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function reducedVariability(input) {
  const bpm = num(input.variabilityBpm);
  const duration = num(input.variabilityDurationMin);
  return (
    input.reducedVariabilityInsideDeceleration === true ||
    (bpm != null && bpm < 5 && duration != null && duration > 50)
  );
}

export function classifyFigo(input) {
  const missing = [];
  const reviews = [];
  const explanations = [];
  const warnings = [
    "Тактику родов программа не назначает. Ниже только класс по таблице 1 FIGO 2015.",
  ];

  const baseline = num(input.baselineBpm);
  const baselineDuration = num(input.baselineDurationMin);
  let baselineLevel = null;
  if (input.baselineUndeterminable === true || baseline == null) {
    missing.push("Базальная частота, уд/мин.");
  } else if (baseline < 100) {
    baselineLevel = "pathological";
    explanations.push(
      "Базальная частота ниже 100 уд/мин. В таблице 1 это патологический признак.",
    );
  } else if (baseline > 160) {
    if (baselineDuration == null) {
      missing.push(
        "Сколько минут базальная частота держится выше 160. Тахикардия в тексте FIGO — выше 160 дольше 10 минут.",
      );
    } else if (baselineDuration > 10) {
      baselineLevel = "suspicious";
      explanations.push(
        "Базальная частота выше 160 дольше 10 минут: это тахикардия. В патологическом столбце таблицы 1 указана только частота ниже 100, поэтому по таблице признак подозрительный, не патологический.",
      );
    } else {
      reviews.push(
        "Частота выше 160, но короче или ровно 10 минут. Определение тахикардии FIGO требует больше 10 минут, а нормальный диапазон — 110–160. Класс по этому признаку не закрыт.",
      );
    }
  } else if (baseline < 110) {
    baselineLevel = "suspicious";
    explanations.push(
      "Базальная частота 100–109 уд/мин: норма таблицы 110–160 не выполнена, порог патологии ниже 100 не достигнут. Признак подозрительный.",
    );
  } else {
    baselineLevel = "normal";
    explanations.push("Базальная частота 110–160 уд/мин: нормальный столбец таблицы 1.");
  }

  const variability = num(input.variabilityBpm);
  const variabilityDuration = num(input.variabilityDurationMin);
  let variabilityLevel = null;
  if (input.sinusoidal === true) {
    const sineDuration = num(input.sinusoidalDurationMin);
    if (sineDuration == null) {
      missing.push(
        "Длительность синусоидального ритма, минуты. В FIGO патологический порог — больше 30 минут.",
      );
    } else if (sineDuration > 30) {
      variabilityLevel = "pathological";
      explanations.push(
        "Синусоидальный ритм дольше 30 минут: патологический признак вариабельности в таблице 1.",
      );
    } else {
      reviews.push(
        "Отмечен синусоидальный ритм короче или ровно 30 минут. Патологический порог таблицы 1 — больше 30 минут. Класс по этому признаку не закрыт.",
      );
    }
  } else if (variability == null) {
    missing.push("Вариабельность, уд/мин, размах от минимума до максимума.");
  } else if (variability >= 5 && variability <= 25) {
    variabilityLevel = "normal";
    explanations.push("Вариабельность 5–25 уд/мин: нормальный столбец таблицы 1.");
  } else if (variability < 5) {
    if (variabilityDuration == null) {
      missing.push(
        "Сколько минут вариабельность ниже 5. Патологический порог FIGO — больше 50 минут.",
      );
    } else if (variabilityDuration > 50) {
      variabilityLevel = "pathological";
      explanations.push(
        "Вариабельность ниже 5 уд/мин дольше 50 минут: патологический признак таблицы 1.",
      );
    } else {
      variabilityLevel = "suspicious";
      explanations.push(
        "Вариабельность ниже 5 уд/мин, но не дольше 50 минут. Норма не выполнена, патологический порог не достигнут. Признак подозрительный.",
      );
    }
  } else if (variabilityDuration == null) {
    missing.push(
      "Сколько минут вариабельность выше 25. Патологический порог FIGO для повышенной вариабельности — больше 30 минут.",
    );
  } else if (variabilityDuration > 30) {
    variabilityLevel = "pathological";
    explanations.push(
      "Вариабельность выше 25 уд/мин дольше 30 минут: патологический признак таблицы 1.",
    );
  } else {
    variabilityLevel = "suspicious";
    explanations.push(
      "Вариабельность выше 25 уд/мин, но не дольше 30 минут. Норма не выполнена, патологический порог не достигнут. Признак подозрительный.",
    );
  }

  const type = input.decelerationType;
  const repetitive = input.decelerationsRepetitive;
  const patternDuration = num(input.decelerationPatternDurationMin);
  const prolongedMin = num(input.prolongedDecelerationMin);
  let decelerationLevel = null;

  if (type == null) {
    missing.push("Тип децелераций: нет, ранние, вариабельные, поздние или пролонгированные.");
  } else if (prolongedMin != null && prolongedMin > 5) {
    decelerationLevel = "pathological";
    explanations.push(
      "Одна пролонгированная децелерация дольше 5 минут: патологический признак таблицы 1.",
    );
  } else if (type === "none") {
    decelerationLevel = "normal";
    explanations.push("Децелераций нет: нормальный столбец таблицы 1.");
  } else if (repetitive == null && type !== "prolonged") {
    missing.push(
      "Децелерации повторные? В FIGO повторные — больше чем с половиной схваток.",
    );
  } else if (
    repetitive === true &&
    (type === "late" || type === "prolonged")
  ) {
    if (patternDuration == null && prolongedMin == null) {
      missing.push(
        "Сколько минут длятся повторные поздние или пролонгированные децелерации.",
      );
    } else {
      const minutes = patternDuration ?? prolongedMin;
      const reduced = reducedVariability(input);
      if (minutes > 30 || (minutes > 20 && reduced)) {
        decelerationLevel = "pathological";
        explanations.push(
          reduced && minutes <= 30
            ? "Повторные поздние или пролонгированные децелерации дольше 20 минут на фоне сниженной вариабельности: патологический признак таблицы 1."
            : "Повторные поздние или пролонгированные децелерации дольше 30 минут: патологический признак таблицы 1.",
        );
      } else {
        decelerationLevel = "suspicious";
        explanations.push(
          "Повторные децелерации есть, но патологический порог таблицы 1 (дольше 30 минут, или дольше 20 при сниженной вариабельности) не достигнут. Признак подозрительный.",
        );
      }
    }
  } else if (type === "prolonged" || (prolongedMin != null && prolongedMin > 3)) {
    reviews.push(
      "Пролонгированная децелерация есть, но порог таблицы 1 для одной такой децелерации — дольше 5 минут, и она не отмечена как повторная дольше 30 минут. Класс по децелерациям не закрыт.",
    );
  } else if (repetitive === true) {
    decelerationLevel = "suspicious";
    explanations.push(
      "Децелерации повторные, поэтому нормальный столбец «без повторных децелераций» не выполнен. Для патологического столбца таблица 1 требует поздние или пролонгированные. Признак подозрительный.",
    );
    if (type === "late") {
      warnings.push(
        "Единичные поздние децелерации в патологический столбец FIGO не входят: там нужны повторные. Это не правило NICE. NICE с ноября 2025 относит поздние децелерации к красному признаку независимо от повторности. Сейчас выбран FIGO.",
      );
    }
  } else {
    decelerationLevel = "normal";
    explanations.push(
      "Децелерации не повторные и не достигают патологического порога одной пролонгированной децелерации дольше 5 минут.",
    );
    if (type === "late") {
      warnings.push(
        "По таблице FIGO 2015 неповторные поздние децелерации не стоят в патологическом столбце. NICE NG229 с ноября 2025 считает поздние децелерации красным признаком и без повторности. Этот разбор идёт только по FIGO.",
      );
    }
  }

  if (input.accelerationsPresent === false) {
    explanations.push(
      "Акцелераций нет. В подписи к таблице 1 отсутствие акцелераций в родах имеет неопределённое значение и само по себе класс не меняет.",
    );
  } else if (input.accelerationsPresent === true) {
    explanations.push(
      "Акцелерации есть. В подписи к таблице 1 их наличие обозначает плод без гипоксии и ацидоза. Класс таблицы при этом всё равно считается по трём строкам.",
    );
  }

  const contractions = num(input.contractionsPer10Min);
  if (contractions != null && contractions > 5) {
    explanations.push(
      "Схваток больше 5 за 10 минут. FIGO называет это тахисистолией, если так в двух соседних десятиминутках или в среднем за 30 минут. В таблицу 1 класса этот пункт не входит, поэтому класс из-за него не меняется.",
    );
  }

  const features = [
    { id: "baseline", label: "Базальная частота", level: baselineLevel },
    { id: "variability", label: "Вариабельность", level: variabilityLevel },
    { id: "decelerations", label: "Децелерации", level: decelerationLevel },
  ].filter((feature) => feature.level);

  if (missing.length > 0) {
    return result({
      status: "INSUFFICIENT_DATA",
      protocol: "FIGO_CTG_2015",
      protocolVersion: FIGO_VERSION,
      features,
      explanations,
      warnings: [...warnings, ...missing.map((item) => `Не хватает: ${item}`)],
      limitations: ["Без недостающих полей класс FIGO не ставится."],
    });
  }

  if (reviews.length > 0 && !features.some((feature) => feature.level === "pathological")) {
    return result({
      status: "NEEDS_REVIEW",
      protocol: "FIGO_CTG_2015",
      protocolVersion: FIGO_VERSION,
      features,
      explanations: [...explanations, ...reviews],
      warnings,
      limitations: ["Есть признак, который таблица 1 прямо не закрывает. Общий класс не ставится."],
    });
  }

  let classification = "normal";
  let classificationLabel = "Нормальная";
  if (features.some((feature) => feature.level === "pathological")) {
    classification = "pathological";
    classificationLabel = "Патологическая";
  } else if (
    features.some((feature) => feature.level === "suspicious") ||
    reviews.length > 0
  ) {
    classification = "suspicious";
    classificationLabel = "Подозрительная";
  }

  if (classification === "normal") {
    explanations.push(
      "Все три строки таблицы 1 в нормальном столбце: плод без гипоксии и ацидоза по формулировке FIGO. Это слова таблицы, не заключение о способе родов.",
    );
  } else if (classification === "suspicious") {
    explanations.push(
      "Есть отклонение от нормы без патологического признака таблицы 1: низкая вероятность гипоксии и ацидоза по формулировке FIGO.",
    );
  } else {
    explanations.push(
      "Есть патологический признак таблицы 1: высокая вероятность гипоксии и ацидоза по формулировке FIGO.",
    );
  }

  if (reviews.length > 0) {
    warnings.push(...reviews);
  }

  return result({
    status: "READY",
    protocol: "FIGO_CTG_2015",
    protocolVersion: FIGO_VERSION,
    classification,
    classificationLabel,
    features,
    explanations,
    warnings,
    limitations: ["Разбор только интранатальный и только по FIGO 2015."],
  });
}

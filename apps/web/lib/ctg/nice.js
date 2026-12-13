import { result } from "./result.js";

export const NICE_VERSION =
  "NICE NG229 Fetal monitoring in labour. Опубликовано 14 декабря 2022, последнее учтённое обновление 25 марта 2026. Цвета децелераций: рекомендация 1.4.24 с поправкой 2025. Общий класс: 1.4.32.";

function num(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function feature(id, label, band, detail) {
  return { id, label, band, detail };
}

export function classifyNice(input) {
  const missing = [];
  const gaps = [];
  const features = [];
  const explanations = [];
  const warnings = [
    "Тактику родов программа не назначает. Ниже только белые, янтарные и красные признаки NG229 и общий класс по рекомендации 1.4.32.",
  ];

  const baseline = num(input.baselineBpm);
  const rise = input.baselineRiseAtLeast20 === true;
  const second = input.labourStage === "active_second";

  if (input.baselineUndeterminable === true) {
    features.push(
      feature(
        "baseline",
        "Базальная частота",
        "amber",
        "Базальную частоту определить нельзя: янтарный признак, рекомендация 1.4.15.",
      ),
    );
  } else if (baseline == null) {
    missing.push("Базальная частота, уд/мин, или отметка, что её нельзя определить.");
  } else if (rise && input.labourStage == null) {
    missing.push(
      "Период родов. Подъём базы на 20 уд/мин в активном втором периоде NG229 считает красным признаком (1.4.37), вне его — янтарным (1.4.15).",
    );
  } else if (baseline < 100 || baseline > 160 || (rise && second)) {
    const detail =
      rise && second && baseline >= 100 && baseline <= 160
        ? "Подъём базальной частоты на 20 уд/мин и больше в активном втором периоде: красный признак, рекомендация 1.4.37."
        : "Базальная частота ниже 100 или выше 160 уд/мин: красный признак, рекомендация 1.4.15.";
    features.push(feature("baseline", "Базальная частота", "red", detail));
  } else if (rise || (baseline >= 100 && baseline <= 109)) {
    const detail =
      baseline >= 100 && baseline <= 109
        ? "Базальная частота 100–109 уд/мин: янтарный признак, рекомендация 1.4.15. Рекомендация 1.4.16 говорит продолжать обычное наблюдение, если такая частота стабильна всю родовую деятельность, вариабельность нормальная и нет вариабельных или поздних децелераций. Цвет признака из-за этой оговорки не перекрашивается."
        : "Подъём базальной частоты на 20 уд/мин и больше от начала родов или от прошлого осмотра час назад: янтарный признак, рекомендация 1.4.15.";
    features.push(feature("baseline", "Базальная частота", "amber", detail));
  } else {
    features.push(
      feature(
        "baseline",
        "Базальная частота",
        "white",
        "Стабильная базальная частота 110–160 уд/мин: белый признак, рекомендация 1.4.15.",
      ),
    );
  }

  const variability = num(input.variabilityBpm);
  const variabilityDuration = num(input.variabilityDurationMin);
  if (input.sinusoidal === true) {
    features.push(
      feature(
        "variability",
        "Вариабельность",
        "red",
        "Синусоидальный ритм: красный признак, рекомендация 1.4.18.",
      ),
    );
  } else if (variability == null) {
    missing.push("Вариабельность, уд/мин.");
  } else if (variability >= 5 && variability <= 25) {
    features.push(
      feature(
        "variability",
        "Вариабельность",
        "white",
        "Вариабельность 5–25 уд/мин: белый признак, рекомендация 1.4.18.",
      ),
    );
  } else if (variability < 5) {
    if (variabilityDuration == null) {
      missing.push(
        "Сколько минут вариабельность ниже 5. Янтарный порог NG229 — от 30 до 50 минут, красный — больше 50 минут.",
      );
    } else if (variabilityDuration > 50) {
      features.push(
        feature(
          "variability",
          "Вариабельность",
          "red",
          "Вариабельность ниже 5 уд/мин дольше 50 минут: красный признак, рекомендация 1.4.18.",
        ),
      );
    } else if (variabilityDuration >= 30) {
      features.push(
        feature(
          "variability",
          "Вариабельность",
          "amber",
          "Вариабельность ниже 5 уд/мин от 30 до 50 минут включительно: янтарный признак, рекомендация 1.4.18. Дольше 50 минут было бы красным.",
        ),
      );
    } else {
      features.push(
        feature(
          "variability",
          "Вариабельность",
          "white",
          "Вариабельность ниже 5 уд/мин короче 30 минут. В 1.4.18 такой эпизод не янтарный и не красный. Рекомендация 1.4.19 называет короткие снижения обычными, особенно во сне. Признак отмечен белым с этой оговоркой.",
        ),
      );
    }
  } else if (variabilityDuration == null) {
    missing.push(
      "Сколько минут вариабельность выше 25. До 10 минут включительно это янтарный признак, дольше 10 минут — красный, рекомендация 1.4.18.",
    );
  } else if (variabilityDuration > 10) {
    features.push(
      feature(
        "variability",
        "Вариабельность",
        "red",
        "Вариабельность выше 25 уд/мин дольше 10 минут: красный признак, рекомендация 1.4.18.",
      ),
    );
  } else {
    features.push(
      feature(
        "variability",
        "Вариабельность",
        "amber",
        "Вариабельность выше 25 уд/мин до 10 минут включительно: янтарный признак, рекомендация 1.4.18.",
      ),
    );
  }

  const type = input.decelerationType;
  const prolongedMin = num(input.prolongedDecelerationMin);
  if (input.acuteBradycardia === true || (prolongedMin != null && prolongedMin >= 3)) {
    features.push(
      feature(
        "decelerations",
        "Децелерации",
        "red",
        prolongedMin != null && prolongedMin >= 3
          ? "Одна пролонгированная децелерация 3 минуты или дольше: красный признак, рекомендация 1.4.24."
          : "Острая брадикардия: красный признак, рекомендация 1.4.24.",
      ),
    );
  } else if (type == null) {
    missing.push("Тип децелераций.");
  } else if (type === "none" || type === "early") {
    features.push(
      feature(
        "decelerations",
        "Децелерации",
        "white",
        type === "none"
          ? "Децелераций нет: белый признак, рекомендация 1.4.24."
          : "Ранние децелерации: белый признак, рекомендация 1.4.24.",
      ),
    );
  } else if (type === "late") {
    features.push(
      feature(
        "decelerations",
        "Децелерации",
        "red",
        "Поздние децелерации: красный признак независимо от длительности и повторности. Так рекомендация 1.4.24 сформулирована после поправки ноября 2025 года.",
      ),
    );
  } else if (type === "prolonged") {
    gaps.push(
      "Выбраны пролонгированные децелерации, но длительность меньше 3 минут или не указана. Красный порог 1.4.24 — 3 минуты и больше. Класс по децелерациям не закрыт.",
    );
  } else if (type === "variable") {
    if (input.variableConcerning == null || input.decelerationsRepetitive == null) {
      missing.push(
        "Для вариабельных децелераций нужны два ответа: есть ли настораживающие черты (1.4.22) и повторные ли они, то есть больше чем с половиной схваток.",
      );
    } else if (input.variableConcerning === false) {
      features.push(
        feature(
          "decelerations",
          "Децелерации",
          "white",
          "Вариабельные децелерации без настораживающих черт: белый признак, рекомендация 1.4.24.",
        ),
      );
    } else {
      const duration = num(input.decelerationPatternDurationMin);
      if (duration == null) {
        missing.push("Сколько минут наблюдаются вариабельные децелерации с настораживающими чертами.");
      } else if (input.decelerationsRepetitive === true && duration > 30) {
        features.push(
          feature(
            "decelerations",
            "Децелерации",
            "red",
            "Повторные вариабельные децелерации с настораживающими чертами дольше 30 минут: красный признак, рекомендация 1.4.24.",
          ),
        );
      } else if (input.decelerationsRepetitive === true && duration < 30) {
        features.push(
          feature(
            "decelerations",
            "Децелерации",
            "amber",
            "Повторные вариабельные децелерации с настораживающими чертами короче 30 минут: янтарный признак, рекомендация 1.4.24.",
          ),
        );
      } else if (input.decelerationsRepetitive === false && duration > 30) {
        features.push(
          feature(
            "decelerations",
            "Децелерации",
            "amber",
            "Неповторные вариабельные децелерации с настораживающими чертами дольше 30 минут: янтарный признак, рекомендация 1.4.24.",
          ),
        );
      } else {
        gaps.push(
          "Вариабельные децелерации с настораживающими чертами длятся ровно 30 минут или они неповторные и длятся 30 минут и меньше. Рекомендация 1.4.24 говорит «короче 30» и «дольше 30», этот случай прямо не назван. Класс не ставится.",
        );
      }
    }
  }

  const contractions = num(input.contractionsPer10Min);
  if (input.hypertonus === true) {
    features.push(
      feature(
        "contractions",
        "Схватки",
        "amber",
        "Гипертонус: янтарный признак, рекомендация 1.4.12.",
      ),
    );
  } else if (contractions == null) {
    missing.push("Число схваток за 10 минут.");
  } else if (contractions < 5) {
    features.push(
      feature(
        "contractions",
        "Схватки",
        "white",
        "Меньше 5 схваток за 10 минут: белый признак, рекомендация 1.4.12.",
      ),
    );
  } else if (input.reducedRestingTime === true) {
    features.push(
      feature(
        "contractions",
        "Схватки",
        "amber",
        "5 или больше схваток за 10 минут и укороченный покой между ними: янтарный признак, рекомендация 1.4.12.",
      ),
    );
  } else if (input.reducedRestingTime === false) {
    gaps.push(
      "Схваток 5 или больше за 10 минут, гипертонуса нет и покой между схватками не укорочен. Белый признак 1.4.12 — это меньше 5 схваток. Янтарный — 5 и больше именно с укороченным покоем, либо гипертонус. Этот случай прямо не окрашен. Класс не ставится.",
    );
  } else {
    missing.push(
      "При 5 и более схватках за 10 минут нужно отметить, укорочен ли покой между ними. Без этого цвет по 1.4.12 не выбирается.",
    );
  }

  if (input.accelerationsPresent === true) {
    explanations.push(
      "Акцелерации есть. Рекомендация 1.4.30: даже при сниженной вариабельности это обычно признак, что плод здоров. На цвет четырёх признаков акцелерации не перекрашиваются.",
    );
  } else if (input.accelerationsPresent === false) {
    explanations.push(
      "Акцелераций нет. Рекомендация 1.4.30: на в остальном нормальной кривой это не указывает на ацидоз плода. Общий класс из-за этого не меняется.",
    );
  }

  const scored = features.map((item) => `${item.label}: ${colorName(item.band)}. ${item.detail}`);
  explanations.push(...scored);

  if (missing.length > 0) {
    return result({
      status: "INSUFFICIENT_DATA",
      protocol: "NICE_NG229",
      protocolVersion: NICE_VERSION,
      features,
      explanations,
      warnings: [...warnings, ...missing.map((item) => `Не хватает: ${item}`)],
      limitations: ["NG229 применяется только к КТГ в родах. Общий класс без полного набора признаков не ставится."],
    });
  }

  const reds = features.filter((item) => item.band === "red").length;
  const ambers = features.filter((item) => item.band === "amber").length;

  if (gaps.length > 0 && reds === 0 && ambers < 2) {
    return result({
      status: "NEEDS_REVIEW",
      protocol: "NICE_NG229",
      protocolVersion: NICE_VERSION,
      features,
      explanations: [...explanations, ...gaps],
      warnings,
      limitations: ["Один из признаков рекомендация прямо не окрашивает, а красного признака или двух янтарных нет. Общий класс не ставится."],
    });
  }

  let classification = "normal";
  let classificationLabel = "Нормальная";
  if (reds >= 1 || ambers >= 2) {
    classification = "pathological";
    classificationLabel = "Патологическая";
    explanations.push(
      reds >= 1
        ? "Общий класс по рекомендации 1.4.32: патологическая кривая, потому что есть хотя бы один красный признак."
        : "Общий класс по рекомендации 1.4.32: патологическая кривая, потому что янтарных признаков два или больше.",
    );
  } else if (ambers === 1) {
    classification = "suspicious";
    classificationLabel = "Подозрительная";
    explanations.push(
      "Общий класс по рекомендации 1.4.32: подозрительная кривая, потому что ровно один признак янтарный и красных нет.",
    );
  } else {
    explanations.push(
      "Общий класс по рекомендации 1.4.32: нормальная кривая, все четыре признака белые.",
    );
  }

  if (gaps.length > 0) {
    warnings.push(...gaps);
  }

  return result({
    status: "READY",
    protocol: "NICE_NG229",
    protocolVersion: NICE_VERSION,
    classification,
    classificationLabel,
    features,
    explanations,
    warnings,
    limitations: ["NG229 только для интранатальной КТГ. Стандарты FIGO и ACOG в это заключение не смешиваются."],
  });
}

function colorName(band) {
  if (band === "white") return "белый";
  if (band === "amber") return "янтарный";
  if (band === "red") return "красный";
  return band;
}

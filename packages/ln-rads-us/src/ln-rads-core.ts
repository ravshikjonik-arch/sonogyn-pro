import { categoryMeta, LN_RADS_VERSION } from "./knowledge/categories";
import { analyzeDoppler, dopplerScoreContribution } from "./engine/doppler";
import { analyzeSize, sizeScoreContribution } from "./engine/size-analysis";
import type { LnRadsCategory, LnRadsInput, LnRadsResult } from "./types";
import { formatLnMm, formatLnRatio } from "./format";

function shapeScore(shape: LnRadsInput["shape"]): number {
  switch (shape) {
    case "oval":
      return 0;
    case "round":
      return 2;
    case "lobulated":
      return 2;
    case "irregular":
      return 3;
    case "spiculated":
      return 5;
  }
}

function capsuleScore(c: LnRadsInput["capsule"]): number {
  switch (c) {
    case "intact":
      return 0;
    case "thickened":
      return 1;
    case "interrupted":
      return 2;
    case "infiltrated":
      return 4;
  }
}

function hilumScore(h: LnRadsInput["hilum"]): number {
  switch (h) {
    case "preserved":
      return 0;
    case "compressed":
      return 1;
    case "displaced":
      return 2;
    case "absent":
      return 4;
  }
}

function cortexScore(c: LnRadsInput["cortex"]): number {
  switch (c) {
    case "thin":
      return 0;
    case "uniform_thickening":
      return 1;
    case "focal_thickening":
      return 2;
    case "eccentric_thickening":
      return 3;
    case "bulging":
      return 3;
  }
}

function echogenicityScore(e: LnRadsInput["echogenicity"]): number {
  switch (e) {
    case "normal":
      return 0;
    case "hypoechoic":
      return 1;
    case "markedly_hypoechoic":
      return 2;
    case "heterogeneous":
      return 2;
  }
}

function architectureScore(a: LnRadsInput["architecture"]): number {
  switch (a) {
    case "preserved":
      return 0;
    case "distorted":
      return 2;
    case "replaced":
      return 4;
  }
}

function advancedScore(input: LnRadsInput): { score: number; steps: string[] } {
  let score = 0;
  const steps: string[] = [];

  if (input.calcifications === "microcalcifications") {
    score += 3;
    steps.push("Микрокальцинаты: +3");
  } else if (input.calcifications === "coarse") {
    score += 1;
    steps.push("Грубые кальцинаты: +1");
  }

  if (input.necrosis === "partial") {
    score += 2;
    steps.push("Частичный некроз: +2");
  } else if (input.necrosis === "extensive") {
    score += 4;
    steps.push("Обширный некроз: +4");
  }

  if (input.cysticDegeneration === "present") {
    score += 2;
    steps.push("Кистозная дегенерация: +2");
  }

  if (input.extracapsularExtension === "suspected") {
    score += 3;
    steps.push("Подозрение на ECE: +3");
  } else if (input.extracapsularExtension === "definite") {
    score += 5;
    steps.push("Definite ECE: +5");
  }

  if (input.matting === "present") {
    score += 2;
    steps.push("Matting / конгломерат: +2");
  }

  if (input.elastography === "stiff") {
    score += 2;
    steps.push("Elastography stiff: +2");
  } else if (input.elastography === "intermediate") {
    score += 1;
    steps.push("Elastography intermediate: +1");
  }

  if (input.ceus === "heterogeneous") {
    score += 1;
    steps.push("CEUS heterogeneous: +1");
  } else if (input.ceus === "peripheral") {
    score += 2;
    steps.push("CEUS peripheral enhancement: +2");
  } else if (input.ceus === "non_enhancing_necrosis") {
    score += 3;
    steps.push("CEUS non-enhancing necrosis: +3");
  }

  if (input.cortexThicknessMm !== undefined && input.cortexThicknessMm > 3) {
    score += 1;
    steps.push(`Кора > 3 мм (${formatLnMm(input.cortexThicknessMm)} мм): +1`);
  }

  return { score, steps };
}

function mapCategory(score: number, input: LnRadsInput): LnRadsCategory {
  if (
    input.shape === "spiculated" ||
    input.extracapsularExtension === "definite" ||
    input.necrosis === "extensive" ||
    (input.hilum === "absent" && input.architecture === "replaced")
  ) {
    return 5;
  }

  if (score <= 1 && input.shape === "oval" && input.hilum === "preserved" && input.cortex === "thin") {
    return 1;
  }
  if (score <= 3) return 2;
  if (score <= 6) return 3;
  if (score <= 10) return 4;
  return 5;
}

function collectRedFlags(input: LnRadsInput, lsRatio: number | null): string[] {
  const flags: string[] = [];
  if (input.hilum === "absent") flags.push("Потеря эхогенного hilum");
  if (input.shape === "spiculated" || input.capsule === "infiltrated") flags.push("Спикулообразные или инфильтрированные края");
  if (lsRatio !== null && lsRatio < 1.5) flags.push("Округлая форма (L/S < 1.5)");
  if (input.vascularity === "peripheral" || input.vascularity === "chaotic") flags.push("Изменённый допплеровский рисунок");
  if (input.calcifications === "microcalcifications") flags.push("Микрокальцинаты (корреляция с PTC)");
  if (input.necrosis !== "absent") flags.push("Некроз");
  if (input.extracapsularExtension !== "no") flags.push("Экстракапсулярное распространение");
  if (input.matting === "present") flags.push("Слияние узлов");
  return flags;
}

function additionalImaging(input: LnRadsInput, category: LnRadsCategory): string[] {
  const rec: string[] = [];
  if (category >= 3) rec.push("CEUS при доступности");
  if (category >= 3 && input.elastography === "not_assessed") rec.push("Эластография (SWE/strain)");
  if (category >= 4) rec.push("PET-CT по онкопоказаниям");
  if (input.region.startsWith("level_") || input.region === "head_neck") {
    rec.push("Корреляция с ATA neck guidelines / primary thyroid nodule TI-RADS");
  }
  if (input.region === "axillary" || input.region === "internal_mammary") {
    rec.push("Корреляция с BI-RADS первичного образования МЖ");
  }
  return rec;
}

export function defaultLnRadsInput(): LnRadsInput {
  return {
    longAxisMm: 18,
    shortAxisMm: 7,
    cortexThicknessMm: 2,
    shape: "oval",
    capsule: "intact",
    hilum: "preserved",
    cortex: "thin",
    echogenicity: "normal",
    architecture: "preserved",
    vascularity: "hilar",
    calcifications: "none",
    necrosis: "absent",
    cysticDegeneration: "absent",
    extracapsularExtension: "no",
    matting: "absent",
    elastography: "not_assessed",
    ceus: "not_assessed",
    region: "head_neck",
    clinicalContext: "screening",
  };
}

export function evaluateLnRads(input: LnRadsInput): LnRadsResult {
  const steps: string[] = [];
  let score = 0;

  const sizeAnalysis = analyzeSize(input);
  const lsScore = sizeScoreContribution(sizeAnalysis.lsRatio);
  if (lsScore) steps.push(`L/S ${formatLnRatio(sizeAnalysis.lsRatio)}: +${lsScore}`);
  score += lsScore;

  const shapeS = shapeScore(input.shape);
  if (shapeS) steps.push(`Форма ${input.shape}: +${shapeS}`);
  score += shapeS;

  const capS = capsuleScore(input.capsule);
  if (capS) steps.push(`Кapsula ${input.capsule}: +${capS}`);
  score += capS;

  const hilS = hilumScore(input.hilum);
  if (hilS) steps.push(`Hilum ${input.hilum}: +${hilS}`);
  score += hilS;

  const corS = cortexScore(input.cortex);
  if (corS) steps.push(`Кора ${input.cortex}: +${corS}`);
  score += corS;

  const echoS = echogenicityScore(input.echogenicity);
  if (echoS) steps.push(`Эхогенность ${input.echogenicity}: +${echoS}`);
  score += echoS;

  const archS = architectureScore(input.architecture);
  if (archS) steps.push(`Архитектура ${input.architecture}: +${archS}`);
  score += archS;

  const dopS = dopplerScoreContribution(input.vascularity);
  if (dopS) steps.push(`ЦДК ${input.vascularity}: +${dopS}`);
  score += dopS;

  const adv = advancedScore(input);
  score += adv.score;
  steps.push(...adv.steps);

  const category = mapCategory(score, input);
  const meta = categoryMeta(category);
  const dopplerAnalysis = analyzeDoppler(input.vascularity);
  const redFlags = collectRedFlags(input, sizeAnalysis.lsRatio);

  return {
    category,
    score,
    malignancyRisk: meta.malignancyRisk,
    title: meta.definitionRu,
    decisionPath: steps.length ? steps : ["Существенных подозрительных признаков не выявлено."],
    sizeAnalysis,
    dopplerAnalysis,
    redFlags,
    biopsyRecommended: meta.biopsyRecommended,
    followUpRecommended: category <= 3,
    additionalImaging: additionalImaging(input, category),
    management: meta.managementRu,
  };
}

export { LN_RADS_VERSION };

export const lnRadsOptions = {
  shape: [
    { value: "oval", label: "Овальная" },
    { value: "round", label: "Округлая" },
    { value: "lobulated", label: "Дольчатая" },
    { value: "spiculated", label: "Спикулообразная" },
    { value: "irregular", label: "Неровная" },
  ],
  capsule: [
    { value: "intact", label: "Сохранена" },
    { value: "thickened", label: "Утолщена" },
    { value: "interrupted", label: "Прервана" },
    { value: "infiltrated", label: "Инфильтрирована" },
  ],
  hilum: [
    { value: "preserved", label: "Сохранены" },
    { value: "compressed", label: "Сдавлены" },
    { value: "displaced", label: "Смещены" },
    { value: "absent", label: "Не определяются" },
  ],
  cortex: [
    { value: "thin", label: "Тонкая" },
    { value: "uniform_thickening", label: "Равномерное утолщение" },
    { value: "focal_thickening", label: "Очаговое утолщение" },
    { value: "eccentric_thickening", label: "Эксцентрическое утолщение" },
    { value: "bulging", label: "Выбухание коры" },
  ],
  echogenicity: [
    { value: "normal", label: "Обычная" },
    { value: "hypoechoic", label: "Гипоэхогенная" },
    { value: "markedly_hypoechoic", label: "Выраженно гипоэхогенная" },
    { value: "heterogeneous", label: "Неоднородная" },
  ],
  architecture: [
    { value: "preserved", label: "Сохранена" },
    { value: "distorted", label: "Нарушена" },
    { value: "replaced", label: "Полностью замещена" },
  ],
  region: [
    { value: "head_neck", label: "Голова и шея" },
    { value: "level_i", label: "Уровень I" },
    { value: "level_ii", label: "Уровень II" },
    { value: "level_iii", label: "Уровень III" },
    { value: "level_iv", label: "Уровень IV" },
    { value: "level_v", label: "Уровень V" },
    { value: "level_vi", label: "Уровень VI" },
    { value: "level_vii", label: "Уровень VII" },
    { value: "axillary", label: "Подмышечные" },
    { value: "internal_mammary", label: "Внутренние грудные" },
    { value: "supraclavicular", label: "Надключичные" },
    { value: "pelvic", label: "Тазовые" },
    { value: "external_iliac", label: "Наружные подвздошные" },
    { value: "internal_iliac", label: "Внутренние подвздошные" },
    { value: "obturator", label: "Запирательные" },
    { value: "common_iliac", label: "Общие подвздошные" },
    { value: "paraaortic", label: "Парааортальные" },
    { value: "inguinal", label: "Паховые" },
  ],
  calcifications: [
    { value: "none", label: "Нет" },
    { value: "microcalcifications", label: "Микрокальцинаты" },
    { value: "coarse", label: "Крупные" },
  ],
  necrosis: [
    { value: "absent", label: "Некроз: нет" },
    { value: "partial", label: "Некроз: частичный" },
    { value: "extensive", label: "Некроз: выраженный" },
  ],
  cysticDegeneration: [
    { value: "absent", label: "Кистозный компонент: нет" },
    { value: "present", label: "Кистозный компонент: есть" },
  ],
  extracapsularExtension: [
    { value: "no", label: "Экстракапсулярное распространение: нет" },
    { value: "suspected", label: "Экстракапсулярное распространение: подозрение" },
    { value: "definite", label: "Экстракапсулярное распространение: есть" },
  ],
  matting: [
    { value: "absent", label: "Слияние: нет" },
    { value: "present", label: "Слияние: есть" },
  ],
  elastography: [
    { value: "not_assessed", label: "Не оценивалось" },
    { value: "soft", label: "Мягкий" },
    { value: "intermediate", label: "Промежуточный" },
    { value: "stiff", label: "Жёсткий" },
  ],
  ceus: [
    { value: "not_assessed", label: "CEUS не выполнялось" },
    { value: "homogeneous", label: "Однородное накопление" },
    { value: "heterogeneous", label: "Неоднородное накопление" },
    { value: "peripheral", label: "Периферическое накопление" },
    { value: "non_enhancing_necrosis", label: "Ненакапливающий некроз" },
  ],
} as const;

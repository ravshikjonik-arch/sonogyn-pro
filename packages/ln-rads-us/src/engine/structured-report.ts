import { LN_RADS_VERSION } from "../knowledge/categories";
import { enrichEngineResult } from "./enrich-result";
import type { LnRadsInput, LnReportLevel, LnReportTemplate } from "../types";
import { formatLnAxesRu, formatLnRatio } from "../format";

export type StructuredLnReport = {
  template: LnReportTemplate;
  level: LnReportLevel;
  title: string;
  sections: { heading: string; body: string }[];
  impression: string;
  disclaimer: string;
  plainText: string;
  engine: ReturnType<typeof enrichEngineResult>;
};

const DISCLAIMER =
  "Заключение сформировано калькулятором LN-RADS US (SonoGyn Pro) и не является медицинским диагнозом. " +
  "Интерпретация и клинические решения — за лечащим врачом.";

function regionLabel(region: LnRadsInput["region"]): string {
  const map: Record<string, string> = {
    head_neck: "Голова и шея",
    level_i: "Уровень I",
    level_ii: "Уровень II",
    level_iii: "Уровень III",
    level_iv: "Уровень IV",
    level_v: "Уровень V",
    level_vi: "Уровень VI",
    level_vii: "Уровень VII",
    axillary: "Подмышечные",
    internal_mammary: "Внутренние грудные",
    supraclavicular: "Надключичные",
    pelvic: "Тазовые",
    external_iliac: "Наружные подвздошные",
    internal_iliac: "Внутренние подвздошные",
    obturator: "Запирательные",
    common_iliac: "Общие подвздошные",
    paraaortic: "Парааортальные",
    inguinal: "Паховые",
    other: "Другая область",
  };
  return map[region] ?? region;
}

const BY_FIELD: Record<string, Record<string, string>> = {
  shape: {
    oval: "овальная",
    round: "округлая",
    lobulated: "дольчатая",
    spiculated: "спикулообразная",
    irregular: "неровная",
  },
  capsule: {
    intact: "сохранена",
    thickened: "утолщена",
    interrupted: "прервана",
    infiltrated: "инфильтрирована",
  },
  hilum: {
    preserved: "сохранены",
    compressed: "сдавлены",
    displaced: "смещены",
    absent: "не определяются",
  },
  cortex: {
    thin: "тонкая",
    uniform_thickening: "равномерное утолщение",
    focal_thickening: "очаговое утолщение",
    eccentric_thickening: "эксцентрическое утолщение",
    bulging: "выбухание коры",
  },
  echogenicity: {
    normal: "обычная",
    hypoechoic: "гипоэхогенная",
    markedly_hypoechoic: "выраженно гипоэхогенная",
    heterogeneous: "неоднородная",
  },
  architecture: {
    preserved: "сохранена",
    distorted: "нарушена",
    replaced: "полностью замещена",
  },
  calcifications: { none: "нет", microcalcifications: "микрокальцинаты", coarse: "крупные" },
  necrosis: { absent: "нет", partial: "частичный", extensive: "выраженный" },
  cystic: { absent: "нет", present: "есть" },
  ece: { no: "нет", suspected: "подозрение", definite: "есть" },
  matting: { absent: "нет", present: "есть" },
  elastography: {
    not_assessed: "не оценивалось",
    soft: "мягкий",
    intermediate: "промежуточный",
    stiff: "жёсткий",
  },
  ceus: {
    not_assessed: "не выполнялось",
    homogeneous: "однородное накопление",
    heterogeneous: "неоднородное накопление",
    peripheral: "периферическое накопление",
    non_enhancing_necrosis: "ненакапливающий некроз",
  },
};

function ruValue(field: keyof typeof BY_FIELD, value: string): string {
  return BY_FIELD[field][value] ?? value;
}

function inferTemplate(category: number): LnReportTemplate {
  if (category <= 1) return "normal";
  if (category === 2) return "reactive";
  if (category === 3) return "inflammatory";
  if (category === 4) return "suspicious";
  return "metastatic";
}

function buildSections(input: LnRadsInput, engine: ReturnType<typeof enrichEngineResult>, level: LnReportLevel) {
  const { sizeAnalysis, dopplerAnalysis, categoryMeta: meta } = engine;
  const ls = formatLnRatio(sizeAnalysis.lsRatio);

  const morphology = [
    `Локализация: ${regionLabel(input.region)}`,
    `Размеры: ${formatLnAxesRu(input.longAxisMm, input.shortAxisMm)} (L/S = ${ls})`,
    `Форма: ${ruValue("shape", input.shape)}; капсула: ${ruValue("capsule", input.capsule)}`,
    `Ворота: ${ruValue("hilum", input.hilum)}; кора: ${ruValue("cortex", input.cortex)}`,
    `Эхогенность: ${ruValue("echogenicity", input.echogenicity)}; архитектоника: ${ruValue("architecture", input.architecture)}`,
  ].join("\n");

  const doppler = [
    `ЦДК: ${dopplerAnalysis.pattern}`,
    dopplerAnalysis.clinicalSignificance,
    level !== "short" ? dopplerAnalysis.teachingExplanation : "",
  ]
    .filter(Boolean)
    .join("\n");

  const advanced =
    level === "short"
      ? ""
      : [
          `Кальцинаты: ${ruValue("calcifications", input.calcifications)}`,
          `Некроз: ${ruValue("necrosis", input.necrosis)}`,
          `Кистозная дегенерация: ${ruValue("cystic", input.cysticDegeneration)}`,
          `Экстракапсулярное распространение: ${ruValue("ece", input.extracapsularExtension)}`,
          `Слияние: ${ruValue("matting", input.matting)}`,
          input.elastography ? `Эластография: ${ruValue("elastography", input.elastography)}` : "",
          input.ceus && input.ceus !== "not_assessed" ? `CEUS: ${ruValue("ceus", input.ceus)}` : "",
        ]
          .filter(Boolean)
          .join("\n");

  const differential =
    level === "expert"
      ? [
          "Дифференциальный диагноз:",
          ...engine.differential.mostLikely.map((p) => `• ${p.nameRu} (наиболее вероятно)`),
          ...engine.differential.alternatives.map((p) => `• ${p.nameRu}`),
        ].join("\n")
      : engine.differential.mostLikely.map((p) => p.nameRu).join(", ");

  const management = [
    `LN-RADS ${engine.category}: ${meta.definitionRu}`,
    `Риск злокачественности: ${meta.malignancyRisk}`,
    meta.managementRu,
    engine.biopsyRecommended ? "Рекомендована биопсия (FNA/core)." : "Биопсия не требуется при типичной картине.",
    engine.additionalImaging.length ? `Доп. визуализация: ${engine.additionalImaging.join("; ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const sections = [
    { heading: "Морфология", body: morphology },
    { heading: "ЦДК", body: doppler },
  ];

  if (advanced) sections.push({ heading: "Дополнительные признаки", body: advanced });
  if (differential) sections.push({ heading: "Дифференциальный диагноз", body: differential });
  sections.push({ heading: "Заключение и рекомендации", body: management });

  if (level === "expert") {
    sections.push({
      heading: "Ход оценки",
      body: engine.decisionPath.join("\n"),
    });
  }

  return sections;
}

export function generateStructuredReport(
  input: LnRadsInput,
  options?: { level?: LnReportLevel; template?: LnReportTemplate },
): StructuredLnReport {
  const engine = enrichEngineResult(input);
  const level = options?.level ?? "standard";
  const template = options?.template ?? inferTemplate(engine.category);
  const meta = engine.categoryMeta;

  const sections = buildSections(input, engine, level);
  const impression = `LN-RADS ${engine.category} — ${meta.label}. ${meta.managementRu}`;

  const plainText = [
    `LN-RADS US · ${LN_RADS_VERSION}`,
    "",
    ...sections.flatMap((s) => [`## ${s.heading}`, s.body, ""]),
    `Импрессия: ${impression}`,
    "",
    DISCLAIMER,
  ].join("\n");

  return {
    template,
    level,
    title: `LN-RADS ${engine.category} · ${regionLabel(input.region)}`,
    sections,
    impression,
    disclaimer: DISCLAIMER,
    plainText,
    engine,
  };
}

export function reportTemplates(): { id: LnReportTemplate; labelRu: string }[] {
  return [
    { id: "normal", labelRu: "Неизменённый узел" },
    { id: "reactive", labelRu: "Реактивный узел" },
    { id: "inflammatory", labelRu: "Воспалительный узел" },
    { id: "suspicious", labelRu: "Подозрительный узел" },
    { id: "metastatic", labelRu: "Метастатический узел" },
    { id: "lymphoma", labelRu: "Лимфома" },
  ];
}

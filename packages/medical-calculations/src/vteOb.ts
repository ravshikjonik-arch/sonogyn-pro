/**
 * Риск венозных тромбоэмболических осложнений (ВТЭО) при беременности и в послеродовом
 * периоде — балльная оценка факторов риска с группировкой и направлениями профилактики.
 * По мотивам КР МЗ РФ «Тромботические осложнения в акушерстве» (2021) и RCOG
 * Green-top 377a; формулировки и факторный набор собственные, упрощённые.
 * Дозы НМГ, длительность и режим — определяет лечащий врач по действующим КР.
 * Справочная поддержка для врачей. Не является диагнозом — решение за врачом.
 */

export type VteObFactor = { id: string; label: string; antenatal: number; postnatal: number };

export const VTE_FACTORS: VteObFactor[] = [
  { id: "previousVte", label: "ВТЭО в анамнезе", antenatal: 4, postnatal: 4 },
  { id: "highThrombophilia", label: "Высокий риск тромбофилии (АФС, гомозиготная F2/F5, комбинированная)", antenatal: 3, postnatal: 3 },
  { id: "lowThrombophilia", label: "Тромбофилия низкого риска (гетерозиготная F5/F2, протеин C/S)", antenatal: 1, postnatal: 2 },
  { id: "familyVte", label: "ВТЭО у родственников 1-й линии", antenatal: 1, postnatal: 1 },
  { id: "ageGe35", label: "Возраст ≥35 лет", antenatal: 1, postnatal: 1 },
  { id: "bmiGe30", label: "ИМТ ≥30 кг/м²", antenatal: 1, postnatal: 1 },
  { id: "parityGe3", label: "Паритет ≥3", antenatal: 1, postnatal: 1 },
  { id: "smoking", label: "Курение", antenatal: 1, postnatal: 1 },
  { id: "varicose", label: "Варикозное расширение вен с флебитом/обширное", antenatal: 1, postnatal: 1 },
  { id: "immobility", label: "Иммобилизация/строгий постельный режим", antenatal: 1, postnatal: 1 },
  { id: "ohss", label: "СГЯ (I триместр)", antenatal: 4, postnatal: 4 },
  { id: "multiplePregnancy", label: "Многоплодная беременность", antenatal: 1, postnatal: 1 },
  { id: "art", label: "ЭКО/АРТ", antenatal: 1, postnatal: 1 },
  { id: "hyperemesis", label: "Гипергемезис/дегидратация", antenatal: 1, postnatal: 1 },
  { id: "systemicDisease", label: "Системное воспалительное/аутоиммунное заболевание", antenatal: 1, postnatal: 1 },
  { id: "cesarean", label: "Кесарево сечение", antenatal: 0, postnatal: 2 },
  { id: "instrumental", label: "Инструментальные роды", antenatal: 0, postnatal: 1 },
  { id: "prolongedSecondStage", label: "Затяжной II период родов", antenatal: 0, postnatal: 1 },
  { id: "pphOver1000", label: "Кровопотеря >1000 мл", antenatal: 0, postnatal: 1 },
  { id: "preterm", label: "Преждевременные роды (<37 нед)", antenatal: 0, postnatal: 1 },
  { id: "stillbirth", label: "Антенатальная гибель плода в текущей беременности", antenatal: 0, postnatal: 1 },
  { id: "preeclampsia", label: "Преэклампсия", antenatal: 0, postnatal: 1 },
  { id: "infection", label: "Инфекция в родах/послеродовом периоде", antenatal: 0, postnatal: 1 },
];

export type VteObInput = {
  antenatalFactorIds?: string[];
  postnatalFactorIds?: string[];
  /** false = только антенатальная оценка */
  includePostnatal?: boolean;
};

export type VteObGroup = "low" | "intermediate" | "high";

export type VteObResult = {
  antenatalScore: number;
  postnatalScore: number | null;
  group: VteObGroup;
  groupLabel: string;
  matchedFactors: string[];
  prophylaxis: string[];
  attribution: string;
  disclaimer: string;
};

const DISCLAIMER =
  "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.";
const ATTRIBUTION =
  "Балльная оценка по мотивам КР МЗ РФ «Тромботические осложнения в акушерстве» (2021) и RCOG GTG 377a. Формулировки собственные, набор факторов упрощён.";

function score(ids: string[] | undefined, side: "antenatal" | "postnatal"): { total: number; labels: string[] } {
  let total = 0;
  const labels: string[] = [];
  for (const id of ids ?? []) {
    const f = VTE_FACTORS.find((x) => x.id === id);
    if (!f) continue;
    total += f[side];
    if (f[side] > 0) labels.push(f.label);
  }
  return { total, labels };
}

function groupAntenatal(n: number): VteObGroup {
  if (n >= 3) return "high";
  if (n === 2) return "intermediate";
  return "low";
}

function groupPostnatal(n: number): VteObGroup {
  return n >= 2 ? "high" : "low";
}

function prophylaxisFor(group: VteObGroup, postnatal: boolean): string[] {
  const when = postnatal ? "послеродовый период" : "беременность";
  if (group === "low") {
    return [
      `${when}: базовые меры — ранняя мобилизация, адекватная гидратация, избегать длительной иммобилизации.`,
      "Переоценка факторов риска при каждом значимом изменении состояния.",
    ];
  }
  if (group === "intermediate") {
    return [
      `${when}: НМГ в профилактической дозе — рассмотреть (решение врача), компрессионный трикотаж.`,
      "Переоценка факторов риска; при нарастании суммы баллов — пересмотр тактики.",
    ];
  }
  return [
    `${when}: НМГ в профилактической или промежуточной дозе по действующим КР (решение врача), компрессионный трикотаж.`,
    "Организованный план ведения: длительность профилактики, наблюдение, информирование о признаках ВТЭО.",
  ];
}

export function evaluateVteObstetric(input: VteObInput): VteObResult {
  const ant = score(input.antenatalFactorIds, "antenatal");
  const includePost = input.includePostnatal !== false;
  const post = includePost ? score(input.postnatalFactorIds, "postnatal") : null;

  const antenatalGroup = groupAntenatal(ant.total);
  const postnatalGroup = post ? groupPostnatal(post.total) : antenatalGroup;
  const group: VteObGroup = post
    ? postnatalGroup === "high" || antenatalGroup === "high"
      ? "high"
      : postnatalGroup === "intermediate" || antenatalGroup === "intermediate"
        ? "intermediate"
        : "low"
    : antenatalGroup;

  const labels = Array.from(new Set([...ant.labels, ...(post?.labels ?? [])]));
  const groupLabel = group === "high" ? "Высокий риск" : group === "intermediate" ? "Промежуточный риск" : "Низкий риск";
  const prophylaxis = prophylaxisFor(group, Boolean(post));
  prophylaxis.push("Дозы, режим и длительность НМГ определяет лечащий врач по действующим КР.");

  return {
    antenatalScore: ant.total,
    postnatalScore: post ? post.total : null,
    group,
    groupLabel,
    matchedFactors: labels,
    prophylaxis,
    attribution: ATTRIBUTION,
    disclaimer: DISCLAIMER,
  };
}

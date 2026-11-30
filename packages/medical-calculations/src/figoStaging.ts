/**
 * FIGO-стадирование: рак шейки матки (2018), рак эндометрия (2023, структурный
 * контур), рак яичников (2014). Классификации публичные; формулировки собственные.
 * Структурный контур эндометрия 2023 не замещает молекулярную подклассификацию —
 * она вводится отдельным полем и отражается в примечаниях.
 * Справочная поддержка для врачей. Не является диагнозом — решение за врачом.
 */

export type FigoCervixInput = {
  /** Инвазия стромы при микрокарциноме, мм (для IA) */
  invasionMm?: number;
  /** Наибольший размер, мм (для IB/IIA) */
  tumorSizeMm?: number;
  upperVagina?: boolean;
  lowerVagina?: boolean;
  parametrial?: boolean;
  pelvicWall?: boolean;
  hydronephrosis?: boolean;
  bladderRectalMucosa?: boolean;
  distant?: boolean;
  nodes?: "none" | "pelvic" | "paraAortic";
};

export type FigoEndometriumInput = {
  myometrialInvasion: "none" | "lt50" | "ge50";
  cervixGlands?: boolean;
  cervixStroma?: boolean;
  serosaOrAdnexa?: boolean;
  vaginaOrParametrium?: boolean;
  pelvicNodes?: "none" | "micro" | "macro";
  paraAortic?: boolean;
  bladderRectalMucosa?: boolean;
  peritonealBeyondPelvis?: boolean;
  distant?: boolean;
  molecular?: "POLEmut" | "MMRd" | "p53abn" | "NSMP";
};

export type FigoOvaryInput = {
  laterality: "one" | "both";
  capsuleIntact?: boolean;
  surface?: boolean;
  rupture: "none" | "surgical" | "preoperative";
  positiveCytology?: boolean;
  pelvisImplants?: "none" | "micro" | "macro";
  nodes?: "none" | "le10mm" | "gt10mm";
  peritonealBeyondPelvis?: "none" | "micro" | "le2mm" | "gt2mm";
  pleuralEffusionPositive?: boolean;
  distantParenchymal?: boolean;
};

export type FigoResult = {
  stage: string;
  descriptor: string;
  notes: string[];
  attribution: string;
  disclaimer: string;
};

const DISCLAIMER =
  "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.";

const ATTR_CERVIX =
  "FIGO 2018 (Bhatla N et al., Int J Gynaecol Obstet 2019): стадирование рака шейки матки. Формулировки собственные.";
const ATTR_ENDO =
  "FIGO 2023 (Amant F et al., Int J Gynaecol Obstet 2023): стадирование рака эндометрия, структурный контур; молекулярная классификация — примечанием. Формулировки собственные.";
const ATTR_OVARY =
  "FIGO 2014 (Prat J, Int J Gynaecol Obstet 2014): стадирование рака яичников. Формулировки собственные.";

export function stageCervix(input: FigoCervixInput): FigoResult {
  const notes: string[] = [];
  let stage: string;
  let descriptor: string;

  if (input.distant) {
    stage = "IVB";
    descriptor = "Отдалённые метастазы";
  } else if (input.nodes === "paraAortic") {
    stage = "IIIC2";
    descriptor = "Метастазы в парааортальных лимфоузлах (±тазовые)";
    notes.push("Буквы r/p указывают способ оценки (визуальная/патологическая) — заполняет врач.");
  } else if (input.nodes === "pelvic") {
    stage = "IIIC1";
    descriptor = "Метастазы в тазовых лимфоузлах";
    notes.push("Буквы r/p указывают способ оценки (визуальная/патологическая) — заполняет врач.");
  } else if (input.bladderRectalMucosa) {
    stage = "IVA";
    descriptor = "Прорастание слизистой мочевого пузыря/прямой кишки";
    notes.push("Буллёзный отёк недостаточен для стадии IVA.");
  } else if (input.pelvicWall || input.hydronephrosis) {
    stage = "IIIB";
    descriptor = "Стенка таза и/или гидронефроз/нефункционирующая почка";
  } else if (input.lowerVagina) {
    stage = "IIIA";
    descriptor = "Вовлечение нижней трети влагалища";
  } else if (input.parametrial) {
    stage = "IIB";
    descriptor = "Параметральное вовлечение";
  } else if (input.upperVagina) {
    const big = (input.tumorSizeMm ?? 0) > 40;
    stage = big ? "IIA2" : "IIA1";
    descriptor = `Верхняя треть влагалища без параметрия, размер ${big ? ">4 см" : "≤4 см"}`;
  } else if (input.invasionMm != null && input.invasionMm <= 5) {
    stage = input.invasionMm < 3 ? "IA1" : "IA2";
    descriptor = `Микроинвазия ${input.invasionMm < 3 ? "<3 мм" : "3–5 мм"} (только микроскопически)`;
  } else {
    const size = input.tumorSizeMm ?? 0;
    if (size <= 20) {
      stage = "IB1";
      descriptor = "Опухоль ≤2 см, ограничена шейкой";
    } else if (size <= 40) {
      stage = "IB2";
      descriptor = "Опухоль >2–4 см, ограничена шейкой";
    } else {
      stage = "IB3";
      descriptor = "Опухоль >4 см, ограничена шейкой";
    }
    if (size === 0) notes.push("Размер опухоли не указан — стадия IB требует уточнения размера.");
  }
  if (input.invasionMm != null && input.invasionMm <= 5 && (input.tumorSizeMm ?? 0) > 0) {
    notes.push("При микроинвазии учитывается также горизонтальный размер по FIGO 2018.");
  }

  return { stage, descriptor, notes, attribution: ATTR_CERVIX, disclaimer: DISCLAIMER };
}

export function stageEndometrium(input: FigoEndometriumInput): FigoResult {
  const notes: string[] = [];
  let stage: string;
  let descriptor: string;

  if (input.distant) {
    stage = "IVC";
    descriptor = "Отдалённые метастазы";
  } else if (input.peritonealBeyondPelvis) {
    stage = "IVB";
    descriptor = "Отсевы по брюшине за пределами малого таза";
  } else if (input.bladderRectalMucosa) {
    stage = "IVA";
    descriptor = "Прорастание слизистой мочевого пузыря/прямой кишки";
  } else if (input.paraAortic) {
    stage = "IIIC2";
    descriptor = "Парааортальные лимфоузлы (±тазовые)";
    notes.push("IIIC1i/ii (микро-/макрометастазы) уточняется по патоморфологии.");
  } else if (input.pelvicNodes === "micro" || input.pelvicNodes === "macro") {
    stage = "IIIC1";
    descriptor = input.pelvicNodes === "micro" ? "Тазовые узлы, микрометастазы (IIIC1i)" : "Тазовые узлы, макрометастазы (IIIC1ii)";
  } else if (input.vaginaOrParametrium) {
    stage = "IIIB";
    descriptor = "Влагалище и/или параметрий";
  } else if (input.serosaOrAdnexa) {
    stage = "IIIA";
    descriptor = "Серозная оболочка матки и/или придатки";
    notes.push("В FIGO 2023 подстадии IIIA уточняются по патоморфологии — детализирует врач.");
  } else if (input.cervixStroma) {
    stage = "IIB";
    descriptor = "Инвазия стромы шейки матки";
  } else if (input.cervixGlands) {
    stage = "IIA";
    descriptor = "Вовлечение желез шейки матки (стромальной инвазии нет)";
  } else if (input.myometrialInvasion === "ge50") {
    stage = "IB";
    descriptor = "Инвазия миометрия ≥50%";
  } else {
    stage = "IA";
    descriptor =
      input.myometrialInvasion === "none"
        ? "Опухоль ограничена эндометрием или инвазия миометрия отсутствует"
        : "Инвазия миометрия <50%";
    notes.push("Подстадии IA по FIGO 2023 (IA1/IA2/IA3) зависят от молекулярной классификации — см. примечание.");
  }

  if (input.molecular) {
    const m: Record<string, string> = {
      POLEmut: "POLEmut — благоприятный прогноз; по FIGO 2023 может уточнять стадию IA в сторону снижения.",
      MMRd: "MMRd — промежуточный прогноз; учитывается в подстадировании IA/IIIA.",
      p53abn: "p53abn — неблагоприятный прогноз; может утяжелять итоговую подстадию.",
      NSMP: "NSMP — классификация без специфического молекулярного профиля.",
    };
    notes.push(`Молекулярная подклассификация: ${m[input.molecular]}`);
    notes.push("Итоговую стадию с учётом молекулярного профиля утверждает патоморфолог/консилиум.");
  }

  return { stage, descriptor, notes, attribution: ATTR_ENDO, disclaimer: DISCLAIMER };
}

export function stageOvary(input: FigoOvaryInput): FigoResult {
  const notes: string[] = [];
  let stage: string;
  let descriptor: string;

  if (input.distantParenchymal) {
    stage = "IVB";
    descriptor = "Отдалённые метастазы (в т.ч. паренхиматозные)";
  } else if (input.pleuralEffusionPositive) {
    stage = "IVA";
    descriptor = "Плевральный выпот с позитивной цитологией";
  } else if (input.peritonealBeyondPelvis === "gt2mm") {
    stage = "IIIC";
    descriptor = "Отсевы по брюшине за пределами малого таза >2 мм (±лимфоузлы)";
  } else if (input.peritonealBeyondPelvis === "le2mm") {
    stage = "IIIB";
    descriptor = "Отсевы по брюшине за пределами малого таза ≤2 мм (±лимфоузлы)";
  } else if (input.peritonealBeyondPelvis === "micro") {
    stage = "IIIA2";
    descriptor = "Микроскопические отсевы за пределами малого таза (±лимфоузлы)";
  } else if (input.nodes === "le10mm" || input.nodes === "gt10mm") {
    stage = input.nodes === "le10mm" ? "IIIA1(i)" : "IIIA1(ii)";
    descriptor = input.nodes === "le10mm" ? "Ретроперитонеальные узлы ≤10 мм" : "Ретроперитонеальные узлы >10 мм";
  } else if (input.pelvisImplants === "macro") {
    stage = "IIB";
    descriptor = "Макроскопические импланты в малом тазу (вне придатков)";
  } else if (input.pelvisImplants === "micro") {
    stage = "IIA";
    descriptor = "Микроскопические импланты в малом тазу";
  } else if (input.positiveCytology) {
    stage = "IC3";
    descriptor = "Опухоль ограничена яичниками, позитивные опухолевые клетки в асците/смывах";
    notes.push("Сочетание разрыва/капсулы/цитологии — указывается максимальная подстадия IC и все факты.");
  } else if (input.rupture === "preoperative" || input.surface) {
    stage = "IC2";
    descriptor = "Опухоль ограничена яичниками, разрыв до операции или опухоль на поверхности яичника";
  } else if (input.rupture === "surgical") {
    stage = "IC1";
    descriptor = "Опухоль ограничена яичниками, интраоперационный разрыв";
  } else {
    stage = input.laterality === "both" ? "IB" : "IA";
    descriptor =
      input.laterality === "both"
        ? "Опухоль ограничена обоими яичниками, капсула интактна"
        : "Опухоль ограничена одним яичником, капсула интактна";
    if (input.capsuleIntact === false) notes.push("Капсула не интактна — рассмотреть IC2.");
  }

  if (input.nodes !== "none" && input.peritonealBeyondPelvis !== "none") {
    notes.push("Одновременно положительные узлы и отсевы — в FIGO 2014 суммируются в стадии IIIA2–IIIC по максимуму.");
  }

  return { stage, descriptor, notes, attribution: ATTR_OVARY, disclaimer: DISCLAIMER };
}

export type FigoKind = "cervix" | "endometrium" | "ovary";

export function figoStaging(kind: FigoKind, input: FigoCervixInput | FigoEndometriumInput | FigoOvaryInput): FigoResult {
  if (kind === "cervix") return stageCervix(input as FigoCervixInput);
  if (kind === "endometrium") return stageEndometrium(input as FigoEndometriumInput);
  return stageOvary(input as FigoOvaryInput);
}

/**
 * Персона: врач-практик.
 * Бланк морфологии лимфоузла. Детектор не подключён, сеть не вызывается.
 */

export const LYMPH_NODE_DISCLAIMER =
  "Это бланк врача, не заключение и не результат модели. Детектор не подключён.";

export const LYMPH_NODE_LOCATIONS = [
  { id: "neck", label: "шея" },
  { id: "axilla", label: "подмышечная область" },
  { id: "groin", label: "пах" },
  { id: "supraclavicular", label: "надключичная область" },
  { id: "submandibular", label: "поднижнечелюстная область" },
  { id: "pelvis", label: "таз" },
  { id: "other", label: "другая" },
] as const;

export type LymphNodeLocationId = (typeof LYMPH_NODE_LOCATIONS)[number]["id"];

export type MorphologyAssessment = "not_assessed" | "detected" | "not_detected" | "unknown";

export type LymphNodeShapeValue = "oval" | "round" | "irregular";
export type LymphNodeContourValue = "smooth" | "uneven";
export type LymphNodeEchogenicityValue = "hypoechoic" | "isoechoic" | "hyperechoic";
export type LymphNodeHomogeneityValue = "homogeneous" | "heterogeneous";
export type LymphNodeHilumValue = "preserved" | "displaced" | "not_identified";

export type LymphNodeVascularity =
  | "not_assessed"
  | "hilar"
  | "peripheral"
  | "mixed"
  | "avascular"
  | "unclear";

export type ElastographyUnit = "kpa" | "m_s";

/** Точка на содержании кадра, нормализованная 0–1. Это не пиксели контейнера. */
export type LymphCaliperPoint = { x: number; y: number };

/** Прямоугольник самого снимка внутри object-contain, без полей letterbox. */
export type ObjectContainBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type LymphNodeWorksheet = {
  location: LymphNodeLocationId | null;
  cdcPerformed: boolean;
  elastographyPerformed: boolean;
  longAxisMm: number | null;
  shortAxisMm: number | null;
  cortexThicknessMm: number | null;
  shape: MorphologyAssessment;
  shapeValue: LymphNodeShapeValue | null;
  contour: MorphologyAssessment;
  contourValue: LymphNodeContourValue | null;
  echogenicity: MorphologyAssessment;
  echogenicityValue: LymphNodeEchogenicityValue | null;
  homogeneity: MorphologyAssessment;
  homogeneityValue: LymphNodeHomogeneityValue | null;
  hilum: MorphologyAssessment;
  hilumValue: LymphNodeHilumValue | null;
  cysticChanges: MorphologyAssessment;
  calcifications: MorphologyAssessment;
  necrosis: MorphologyAssessment;
  vascularity: LymphNodeVascularity;
  ediPerformed: boolean;
  ediVascularity: LymphNodeVascularity;
  /** Кадр ЦДК приложен и врач подтвердил отсутствие идентификаторов. Сам файл не хранится. */
  cdiFrameAttached: boolean;
  /** Кадр ЭДК приложен и врач подтвердил отсутствие идентификаторов. Сам файл не хранится. */
  ediFrameAttached: boolean;
  elastographyValue: number | null;
  elastographyUnit: ElastographyUnit;
};

const SHAPE_LABEL: Record<LymphNodeShapeValue, string> = {
  oval: "овальная",
  round: "округлая",
  irregular: "неправильная",
};

const CONTOUR_LABEL: Record<LymphNodeContourValue, string> = {
  smooth: "ровный",
  uneven: "неровный",
};

const ECHO_LABEL: Record<LymphNodeEchogenicityValue, string> = {
  hypoechoic: "гипоэхогенный",
  isoechoic: "изоэхогенный",
  hyperechoic: "гиперэхогенный",
};

const HOMOGENEITY_LABEL: Record<LymphNodeHomogeneityValue, string> = {
  homogeneous: "однородная",
  heterogeneous: "неоднородная",
};

const HILUM_LABEL: Record<LymphNodeHilumValue, string> = {
  preserved: "сохранены",
  displaced: "смещены",
  not_identified: "не определяются",
};

const VASCULAR_LABEL: Record<Exclude<LymphNodeVascularity, "not_assessed">, string> = {
  hilar: "воротный",
  peripheral: "периферический",
  mixed: "смешанный",
  avascular: "аваскулярный",
  unclear: "неясно",
};

export function emptyLymphNodeWorksheet(): LymphNodeWorksheet {
  return {
    location: null,
    cdcPerformed: false,
    elastographyPerformed: false,
    longAxisMm: null,
    shortAxisMm: null,
    cortexThicknessMm: null,
    shape: "not_assessed",
    shapeValue: null,
    contour: "not_assessed",
    contourValue: null,
    echogenicity: "not_assessed",
    echogenicityValue: null,
    homogeneity: "not_assessed",
    homogeneityValue: null,
    hilum: "not_assessed",
    hilumValue: null,
    cysticChanges: "not_assessed",
    calcifications: "not_assessed",
    necrosis: "not_assessed",
    vascularity: "not_assessed",
    ediPerformed: false,
    ediVascularity: "not_assessed",
    cdiFrameAttached: false,
    ediFrameAttached: false,
    elastographyValue: null,
    elastographyUnit: "kpa",
  };
}

function positiveMillimetres(value: number | null): number | null {
  if (value == null || !Number.isFinite(value) || value <= 0) return null;
  return value;
}

/** L/S = длинная / короткая. Нет числа, если хотя бы одна ось пустая, нечисловая или не больше нуля. */
export function lymphNodeLongShortRatio(longAxisMm: number | null, shortAxisMm: number | null): number | null {
  const longAxis = positiveMillimetres(longAxisMm);
  const shortAxis = positiveMillimetres(shortAxisMm);
  if (longAxis == null || shortAxis == null) return null;
  return longAxis / shortAxis;
}

/** Один знак после запятой, разделитель — запятая. */
export function formatOneDecimalComma(value: number): string {
  return value.toFixed(1).replace(".", ",");
}

function formatMillimetres(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace(".", ",");
  return `${text} мм`;
}

function formatFlexibleNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace(".", ",");
}

function positiveSize(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

/** Прямоугольник снимка внутри контейнера object-contain. Null, если любой размер не положительный. */
export function objectContainContentBox(
  containerWidth: number,
  containerHeight: number,
  imageWidth: number,
  imageHeight: number,
): ObjectContainBox | null {
  if (![containerWidth, containerHeight, imageWidth, imageHeight].every(positiveSize)) return null;
  const imageAspect = imageWidth / imageHeight;
  const containerAspect = containerWidth / containerHeight;
  if (imageAspect >= containerAspect) {
    const height = containerWidth / imageAspect;
    const top = (containerHeight - height) / 2;
    const box = { left: 0, top, width: containerWidth, height };
    if (!positiveSize(box.width) || !positiveSize(box.height)) return null;
    return box;
  }
  const width = containerHeight * imageAspect;
  const left = (containerWidth - width) / 2;
  const box = { left, top: 0, width, height: containerHeight };
  if (!positiveSize(box.width) || !positiveSize(box.height)) return null;
  return box;
}

function isUnitInterval(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value <= 1;
}

/** Длина отрезка в пикселях снимка. Null, если точка вне 0–1 или длина не положительная. */
export function segmentPixels(
  a: LymphCaliperPoint,
  b: LymphCaliperPoint,
  naturalWidth: number,
  naturalHeight: number,
): number | null {
  if (![a.x, a.y, b.x, b.y].every(isUnitInterval)) return null;
  if (!positiveSize(naturalWidth) || !positiveSize(naturalHeight)) return null;
  const dx = (b.x - a.x) * naturalWidth;
  const dy = (b.y - a.y) * naturalHeight;
  const length = Math.hypot(dx, dy);
  if (!(length > 0)) return null;
  return length;
}

/** Округление половины от нуля. Сдвиг на 1_000_000 гасит двоичную ошибку перед floor. */
export function roundHalfAwayFromZero(value: number, digits: number): number {
  const factor = 10 ** digits;
  const sign = value < 0 ? -1 : 1;
  const shifted = Math.round(Math.abs(value) * factor * 1_000_000) / 1_000_000;
  const rounded = Math.floor(shifted + 0.5);
  return (sign * rounded) / factor;
}

/** Миллиметры отрезка по шкале. Null, пока шкала не положительная или длины нет. */
export function segmentMillimetres(segmentPx: number | null, scalePx: number | null, scaleMm: number): number | null {
  if (!(scaleMm > 0) || segmentPx == null || scalePx == null) return null;
  if (!(segmentPx > 0) || !(scalePx > 0)) return null;
  return roundHalfAwayFromZero((segmentPx / scalePx) * scaleMm, 2);
}

/** Число для поля ввода: запятая, без лишних нулей. */
export function formatCaliperMillimetres(value: number): string {
  const rounded = roundHalfAwayFromZero(value, 2);
  if (!Number.isFinite(rounded)) return "";
  const sign = rounded < 0 ? "-" : "";
  const text = Math.abs(rounded).toFixed(2).replace(/\.?0+$/, "");
  return `${sign}${text.replace(".", ",")}`;
}

function locationLabel(id: LymphNodeLocationId): string {
  return LYMPH_NODE_LOCATIONS.find((item) => item.id === id)?.label ?? id;
}

function pushAssessment(
  lines: string[],
  state: MorphologyAssessment,
  detectedLine: string | null,
  notDetectedLine: string,
  unknownLine: string,
  missingDetailLine: string,
) {
  if (state === "not_assessed") return;
  if (state === "unknown") {
    lines.push(unknownLine);
    return;
  }
  if (state === "not_detected") {
    lines.push(notDetectedLine);
    return;
  }
  lines.push(detectedLine ?? missingDetailLine);
}

export function lymphNodeLimitations(
  state: Pick<LymphNodeWorksheet, "cdcPerformed" | "ediPerformed" | "elastographyPerformed">,
): string[] {
  const lines = ["Детектор не подключён"];
  if (!state.cdcPerformed) lines.push("ЦДК не выполнялось");
  if (!state.ediPerformed) lines.push("ЭДК не выполнялось");
  if (!state.elastographyPerformed) lines.push("Эластография не выполнялась");
  return lines;
}

export function isLymphNodeDescriptionComplete(state: Pick<LymphNodeWorksheet, "location">): boolean {
  return state.location != null;
}

function dopplerSentence(
  name: "ЦДК" | "ЭДК",
  performed: boolean,
  vascularity: LymphNodeVascularity,
  frameAttached: boolean,
): string {
  let sentence: string;
  if (!performed) sentence = `${name} не выполнялось.`;
  else if (vascularity === "not_assessed") sentence = `${name} выполнялось.`;
  else sentence = `${name} выполнялось. Васкуляризация: ${VASCULAR_LABEL[vascularity]}.`;
  if (frameAttached) sentence = `${sentence} Кадр приложен.`;
  return sentence;
}

/** Текст описания. Строка морфологии попадает сюда только после отметки врача. */
export function describeLymphNodeWorksheet(input: LymphNodeWorksheet): string {
  const lines: string[] = [];

  if (input.location) lines.push(`Локализация: ${locationLabel(input.location)}.`);
  else lines.push("Локализация не выбрана.");

  const longAxis = positiveMillimetres(input.longAxisMm);
  const shortAxis = positiveMillimetres(input.shortAxisMm);
  const cortex = positiveMillimetres(input.cortexThicknessMm);
  if (longAxis != null) lines.push(`Длинная ось: ${formatMillimetres(longAxis)}.`);
  if (shortAxis != null) lines.push(`Короткая ось: ${formatMillimetres(shortAxis)}.`);
  if (cortex != null) lines.push(`Толщина коры: ${formatMillimetres(cortex)}.`);

  const ratio = lymphNodeLongShortRatio(input.longAxisMm, input.shortAxisMm);
  if (ratio != null) lines.push(`L/S: ${formatOneDecimalComma(ratio)}.`);

  pushAssessment(
    lines,
    input.shape,
    input.shapeValue ? `Форма: ${SHAPE_LABEL[input.shapeValue]}.` : null,
    "Форма: врач осмотрел и не обнаружил этот признак.",
    "Форма: неясно.",
    "Форма: выявлено, вариант не выбран.",
  );
  pushAssessment(
    lines,
    input.contour,
    input.contourValue ? `Контур: ${CONTOUR_LABEL[input.contourValue]}.` : null,
    "Контур: врач осмотрел и не обнаружил этот признак.",
    "Контур: неясно.",
    "Контур: выявлено, вариант не выбран.",
  );
  pushAssessment(
    lines,
    input.echogenicity,
    input.echogenicityValue ? `Эхогенность: ${ECHO_LABEL[input.echogenicityValue]}.` : null,
    "Эхогенность: врач осмотрел и не обнаружил этот признак.",
    "Эхогенность: неясно.",
    "Эхогенность: выявлено, вариант не выбран.",
  );
  pushAssessment(
    lines,
    input.homogeneity,
    input.homogeneityValue ? `Однородность: ${HOMOGENEITY_LABEL[input.homogeneityValue]}.` : null,
    "Однородность: врач осмотрел и не обнаружил этот признак.",
    "Однородность: неясно.",
    "Однородность: выявлено, вариант не выбран.",
  );
  pushAssessment(
    lines,
    input.hilum,
    input.hilumValue ? `Жировые ворота: ${HILUM_LABEL[input.hilumValue]}.` : null,
    "Жировые ворота: врач осмотрел и не обнаружил их.",
    "Жировые ворота: неясно.",
    "Жировые ворота: выявлено, вариант не выбран.",
  );
  pushAssessment(
    lines,
    input.cysticChanges,
    "Кистозные изменения: есть.",
    "Кистозные изменения: врач осмотрел и не обнаружил их.",
    "Кистозные изменения: неясно.",
    "Кистозные изменения: есть.",
  );
  pushAssessment(
    lines,
    input.calcifications,
    "Кальцинаты: есть.",
    "Кальцинаты: врач осмотрел и не обнаружил их.",
    "Кальцинаты: неясно.",
    "Кальцинаты: есть.",
  );
  pushAssessment(
    lines,
    input.necrosis,
    "Некроз: есть.",
    "Некроз: врач осмотрел и не обнаружил его.",
    "Некроз: неясно.",
    "Некроз: есть.",
  );

  lines.push(dopplerSentence("ЦДК", input.cdcPerformed, input.vascularity, input.cdiFrameAttached));
  lines.push(dopplerSentence("ЭДК", input.ediPerformed, input.ediVascularity, input.ediFrameAttached));

  if (!input.elastographyPerformed) {
    lines.push("Эластография не выполнялась.");
  } else if (input.elastographyValue != null && Number.isFinite(input.elastographyValue)) {
    const unit = input.elastographyUnit === "m_s" ? "м/с" : "кПа";
    lines.push(`Эластография: ${formatFlexibleNumber(input.elastographyValue)} ${unit}.`);
  } else {
    lines.push("Эластография выполнялась.");
  }

  lines.push(LYMPH_NODE_DISCLAIMER);
  return lines.join("\n");
}

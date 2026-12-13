export type Localization = "ovarian" | "extraovarian";
/** Сторона при овариальной локализации (протокол / share URL). */
export type OvarySide = "left" | "right" | "bilateral";
export type Menopause = "pre" | "post";
export type LesionKind = "physiological" | "nonphysiological" | "normal_ovary";
export type PhysiologicalType = "follicle" | "corpus_luteum";
export type NormalOvaryPattern = "multifollicular" | "typical";
export type Structure = "unilocular" | "multilocular" | "solid";
/** "1" = exactly one complete septation (bilocular, O-RADS US v2022); "1-3" = count not exact (kept for compatibility). */
export type SeptaCount = "0" | "1" | "1-3" | ">3";
export type SeptaThickness = "thin" | "thick";
export type SolidType = "smooth" | "irregular" | "papillary";
export type Echogenicity = "anechoic" | "hypo" | "iso" | "hyper";
export type BloodFlow = "none" | "minimal" | "moderate" | "marked";
export type IotaLesionType =
  | "unilocular_cyst"
  | "unilocular_solid_cyst"
  | "multilocular_cyst"
  | "multilocular_solid_cyst"
  | "solid_tumor"
  | "not_classifiable";
export type PapillaryProjectionCount = "0" | "1" | "2" | "3" | "4plus";
export type PapillaryProjectionSurface = "smooth" | "irregular";
export type IotaColorScore = "1" | "2" | "3" | "4";
export type IotaCenterType = "oncology" | "other";

export type UnilocularSubtype =
  | "simple_cyst"
  | "hemorrhagic"
  | "endometrioma"
  | "dermoid"
  | "paraovarian"
  | "peritoneal_inclusion"
  | "hydrosalpinx"
  | "other";

export type OradsInput = {
  localization?: Localization;
  ovarySide?: OvarySide;
  /** Полных лет; при ≥50 и сомнении в менопаузе — учитывать как постменопаузу (O-RADS US v2022). */
  ageYears?: number;
  /** День менструального цикла (1–35); только для пременопаузы. */
  cycleDay?: number;
  menopause?: Menopause;
  lesionKind?: LesionKind;
  physiologicalType?: PhysiologicalType;
  /** Без focal образования: норма / мультифолликулярный рисунок (O-RADS 1). */
  normalOvaryPattern?: NormalOvaryPattern;
  structure?: Structure;
  unilocularSubtype?: UnilocularSubtype;
  customDescription?: string;
  septaCount?: SeptaCount;
  septaThickness?: SeptaThickness;
  solidComponent?: boolean;
  solidType?: SolidType;
  echogenicity?: Echogenicity;
  lengthMm?: number;
  widthMm?: number;
  heightMm?: number;
  ascites?: boolean;
  bloodFlow?: BloodFlow;
  peritonealNodules?: boolean;
  iotaLesionType?: IotaLesionType;
  papillaryProjectionCount?: PapillaryProjectionCount;
  papillaryProjectionSurface?: PapillaryProjectionSurface;
  largestSolidDiameterMm?: number;
  cystLoculesOver10?: boolean;
  acousticShadows?: boolean;
  iotaColorScore?: IotaColorScore;
  iotaCenterType?: IotaCenterType;
  /** O-RADS US: неполная перегородка во 2-й плоскости. */
  incompleteSeptum?: boolean;
};

/** final — category set by the engine; otherwise category is never a guessed number. */
export type OradsProStatus = "final" | "needs_data" | "reclassify" | "technically_incomplete";

export type OradsProFinalCategory = 1 | 2 | 3 | 4 | 5;

export type OradsProResult = {
  status: OradsProStatus;
  /** 1–5 only when status is "final"; 0 for "technically_incomplete"; null otherwise. */
  category: OradsProFinalCategory | 0 | null;
  /** What the doctor still has to fill in (status "needs_data"). */
  missing: string[];
  riskText: string;
  /** Вероятный паттерн для протокола (функциональная киста, фолликул и т.д.). */
  patternLabel?: string;
  recommendation: string;
  rationale: string;
  volumeMl: number | null;
  warning?: string;
  /** O-RADS US v2022: неполная перегородка → пересчёт как однокамерное. */
  structureReclassified?: boolean;
};

/** @deprecated Используйте OradsProResult — имя сохранено для совместимости с O-RADS Pro UI. */
export type OradsResult = OradsProResult;

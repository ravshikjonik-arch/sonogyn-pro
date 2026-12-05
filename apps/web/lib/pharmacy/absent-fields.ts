/** Fields the open extract does not contain. Same gap for every registration row. */

export const EXTRACT_GAP_SOURCE = "grls-index.json";

export const EXTRACT_ABSENT_FIELDS = [
  { key: "inn", label: "МНН" },
  { key: "dosageForm", label: "Форма выпуска" },
  { key: "manufacturer", label: "Производитель" },
  { key: "indications", label: "Показания" },
  { key: "pregnancy", label: "Беременность" },
  { key: "lactation", label: "Лактация" },
  { key: "interactions", label: "Взаимодействия" },
] as const;

export type ExtractAbsentKey = (typeof EXTRACT_ABSENT_FIELDS)[number]["key"];

export const EXTRACT_ABSENT_LINE = "в локальной базе нет";

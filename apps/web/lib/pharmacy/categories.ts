/** Twelve clinical shelves. Drugs are not auto-tagged: that needs a licensed source. */

export const DRUG_CATEGORY_ASSIGNMENT_NOTE =
  "Отнесение препарата к категории требует лицензированного источника. Автоматическая разметка не выполняется.";

export const DRUG_CATEGORIES = [
  { code: "obstetrics", titleRu: "Акушерство", sortOrder: 1 },
  { code: "gynecology", titleRu: "Гинекология", sortOrder: 2 },
  { code: "reproductive", titleRu: "Репродуктивная медицина", sortOrder: 3 },
  { code: "endocrine_gyn", titleRu: "Гинекологическая эндокринология", sortOrder: 4 },
  { code: "breast", titleRu: "Молочная железа", sortOrder: 5 },
  { code: "urogynecology", titleRu: "Урогинекология", sortOrder: 6 },
  { code: "gyn_oncology", titleRu: "Онкогинекология", sortOrder: 7 },
  { code: "antibacterial", titleRu: "Антибактериальные", sortOrder: 8 },
  { code: "analgesia", titleRu: "Обезболивание", sortOrder: 9 },
  { code: "emergency", titleRu: "Неотложная помощь", sortOrder: 10 },
  { code: "vitamins", titleRu: "Витамины", sortOrder: 11 },
  { code: "hormones", titleRu: "Гормоны", sortOrder: 12 },
] as const;

export type DrugCategoryCode = (typeof DRUG_CATEGORIES)[number]["code"];

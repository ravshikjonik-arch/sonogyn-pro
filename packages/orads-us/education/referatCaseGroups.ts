import { getOradsReferat, type OradsReferatLocale } from "./locale";
import type { OradsReferatCase } from "./types";

export type OradsReferatCaseGroup = {
  sectionId: string;
  titleRu: string;
  cases: OradsReferatCase[];
};

/** Человекочитаемые блоки для раскладки case-01…10 по шагам алгоритма. */
export const ORADS_REFERAT_SECTION_LABELS_RU: Record<string, string> = {
  localization: "1. Локализация (овариальное / экстраовариальное)",
  "ovarian-content": "2. Содержимое и simple cyst",
  "nonsimple-cyst": "3. Simple vs non-simple",
  "wall-septa": "4. Стенка, перегородки, солидный компонент",
  "solid-vascularity": "5. Солидность, папилляры и ЦДК",
};

const SECTION_ORDER = [
  "localization",
  "ovarian-content",
  "nonsimple-cyst",
  "wall-septa",
  "solid-vascularity",
] as const;

/** Все кейсы с картинкой, сгруппированные по sectionId (как в учебном реферате). */
export function getOradsReferatCaseGroups(locale: OradsReferatLocale = "ru"): OradsReferatCaseGroup[] {
  const doc = getOradsReferat(locale);
  const withImage = doc.cases.filter((c) => c.image.trim().length > 0);

  const bySection = new Map<string, OradsReferatCase[]>();
  for (const c of withImage) {
    const list = bySection.get(c.sectionId) ?? [];
    list.push(c);
    bySection.set(c.sectionId, list);
  }

  const groups: OradsReferatCaseGroup[] = [];
  for (const sectionId of SECTION_ORDER) {
    const cases = bySection.get(sectionId);
    if (!cases?.length) continue;
    groups.push({
      sectionId,
      titleRu: ORADS_REFERAT_SECTION_LABELS_RU[sectionId] ?? sectionId,
      cases: [...cases].sort((a, b) => a.number - b.number),
    });
  }

  for (const [sectionId, cases] of bySection) {
    if ((SECTION_ORDER as readonly string[]).includes(sectionId)) continue;
    groups.push({
      sectionId,
      titleRu: ORADS_REFERAT_SECTION_LABELS_RU[sectionId] ?? sectionId,
      cases: [...cases].sort((a, b) => a.number - b.number),
    });
  }

  return groups;
}

/** Кейсы, привязанные к узлу wizard (color score, папилляры…). */
export function getReferatCasesForWizardNode(
  nodeId: string,
  locale: OradsReferatLocale = "ru",
): OradsReferatCase[] {
  const doc = getOradsReferat(locale);
  return doc.cases.filter((c) => c.image && c.wizardNodeIds?.includes(nodeId));
}
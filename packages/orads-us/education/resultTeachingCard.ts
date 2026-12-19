import type { OradsTreePathStep, OradsTreeResult } from "../src/types";
import { ORADS_TEACHING_GALLERY } from "./teachingGallery";

export type OradsResultTeachingCard = {
  id: string;
  src: string;
  title: string;
  /** Category printed on the typical teaching card, if the card shows one number. */
  typicalCategory: number | null;
};

const TYPICAL_CATEGORY: Record<string, number | null> = {
  "hemorrhagic-cyst": 2,
  dermoid: 2,
  endometrioma: 2,
  "paraovarian-cyst": 2,
  "peritoneal-inclusion": 2,
  "normal-ovary": 1,
  "postmenopausal-ovary": 1,
  "functional-cyst": 2,
  "multilocular-cyst": 3,
  "multilocular-free-fluid": 5,
  "unilocular-papillary": null,
  "mural-component": null,
  "corpus-luteum": null,
};

function cardById(id: string): OradsResultTeachingCard {
  const card = ORADS_TEACHING_GALLERY.find((item) => item.id === id);
  if (!card) throw new Error(`Missing teaching card ${id}`);
  return {
    id: card.id,
    src: card.src,
    title: card.title,
    typicalCategory: TYPICAL_CATEGORY[id] ?? null,
  };
}

function answer(path: readonly OradsTreePathStep[], nodeId: string): string | undefined {
  return path.find((step) => step.nodeId === nodeId)?.optionId;
}

/**
 * Teaching card for the finished wizard path.
 * The card illustrates the chosen lesion. The O-RADS category still comes from the calculator result.
 * Mucinous histology is never selected by the wizard, so that card is not returned here.
 */
export function getOradsResultTeachingCard(
  path: readonly OradsTreePathStep[],
  result: OradsTreeResult,
): OradsResultTeachingCard | null {
  const ascites = answer(path, "step_modifier_ascites");
  const locularity = answer(path, "step3_locularity");
  if ((ascites === "ascites" || ascites === "both") && locularity === "multilocular" && result.categoryNumber === 5) {
    return cardById("multilocular-free-fluid");
  }

  const classicType = answer(path, "step3_classic_type");
  if (classicType === "hemorrhagic") return cardById("hemorrhagic-cyst");
  if (classicType === "dermoid") return cardById("dermoid");
  if (classicType === "endometrioma") return cardById("endometrioma");

  const extra = answer(path, "step1_extraovarian");
  if (extra === "paraovarian") return cardById("paraovarian-cyst");
  if (extra === "peritoneal_inclusion") return cardById("peritoneal-inclusion");

  const lesion = answer(path, "step2_lesion_class");
  if (lesion === "normal") {
    return answer(path, "step2_menopause") === "post" ? cardById("postmenopausal-ovary") : cardById("normal-ovary");
  }
  if (answer(path, "step2_physiological_type") === "corpus_luteum") {
    return cardById("corpus-luteum");
  }
  if ((lesion === "simple" || answer(path, "step2_physiological_type") === "follicle") && result.categoryNumber === 2) {
    return cardById("functional-cyst");
  }

  if (
    locularity === "multilocular" &&
    answer(path, "step3_multilocular_wall") === "smooth" &&
    answer(path, "step3_multilocular_solid_gate") === "no_solid" &&
    result.categoryNumber === 3
  ) {
    return cardById("multilocular-cyst");
  }

  const papillary = answer(path, "step4_papillary_count");
  if (papillary === "ge4") return cardById("unilocular-papillary");
  if (papillary === "lt4") return cardById("mural-component");

  if (answer(path, "step3_multilocular_solid_gate") === "with_solid") return cardById("mural-component");
  if (answer(path, "step3_multilocular_irregular_solid_gate") === "with_solid") return cardById("mural-component");

  return null;
}

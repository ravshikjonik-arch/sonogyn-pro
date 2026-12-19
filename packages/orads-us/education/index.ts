import referatRu from "./referat.ru.json";
import type { OradsReferatDocument } from "./types";

export type { OradsReferatCase, OradsReferatCategoryRow, OradsReferatDocument, OradsReferatSection } from "./types";

export { getOradsReferat, ORADS_REFERAT_LOCALES, type OradsReferatLocale } from "./locale";
export {
  getReferatCaseIdForImageRef,
  getReferatImagePath,
  ORADS_REFERAT_CAPTION_BY_REF,
  ORADS_REFERAT_IMAGE_BY_REF,
  ORADS_REFERAT_PUBLIC_IMAGE_BASE,
} from "./referatImageMap";
export { getReferatSectionIdForWizardNode, referatGuideHref } from "./wizardSectionMap";
export {
  getOradsNosologyById,
  getOradsNosologyBySubtype,
  getOradsNosologyPracticeImages,
  getOradsNosologyPreviewImage,
  isOradsNosologyPending,
  isOradsOwnCaseImage,
  ORADS_NOSOLOGY_ATLAS,
  ORADS_NOSOLOGY_PENDING_SUBTYPES,
  ORADS_NOSOLOGY_PUBLIC_IMAGE_BASE,
  ORADS_OWN_CASES_IMAGE_BASE,
  resolveOradsNosologyImageUri,
  type OradsNosologyAtlasEntry,
  type OradsNosologySubtype,
} from "./nosologyAtlas";
export { getOradsResultExamples } from "./resultExamples";
export { getOradsResultTeachingCard, type OradsResultTeachingCard } from "./resultTeachingCard";
export { ORADS_TEACHING_GALLERY, type OradsTeachingGalleryCard } from "./teachingGallery";
export {
  getOradsReferatCaseGroups,
  getReferatCasesForWizardNode,
  ORADS_REFERAT_SECTION_LABELS_RU,
  type OradsReferatCaseGroup,
} from "./referatCaseGroups";
export {
  getOradsCategoryPhotoCards,
  listOradsCategoryPhotoCards,
  ORADS_ACR_CATEGORY_META,
  ORADS_PHOTO_CARD_DISCLAIMER_RU,
  parseOradsCategoryFromHint,
  type OradsAcrCategoryMeta,
  type OradsAcrDescriptorGroup,
  type OradsPhotoCategoryId,
  type OradsCategoryPhotoCard,
} from "./categoryPhotoCards";

export const ORADS_REFERAT_RU = referatRu as OradsReferatDocument;

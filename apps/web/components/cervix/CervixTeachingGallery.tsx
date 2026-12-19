"use client";

import { CERVIX_TEACHING_GALLERY } from "@repo/clinical-reference";

import { TeachingCardGallery } from "@/components/clinical/TeachingCardGallery";

/** Учебная карточка полипа цервикального канала. */
export function CervixTeachingGallery() {
  return (
    <TeachingCardGallery
      headingId="cervix-teaching-gallery-title"
      title="Шейка матки · УЗИ"
      intro="Учебная карточка для сравнения. Не является диагнозом. Интерпретацию выполняет лечащий специалист."
      cards={CERVIX_TEACHING_GALLERY}
    />
  );
}

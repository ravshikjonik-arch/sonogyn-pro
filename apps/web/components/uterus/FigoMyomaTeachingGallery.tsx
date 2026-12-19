"use client";

import { FIGO_TEACHING_GALLERY } from "@repo/clinical-reference";

import { TeachingCardGallery } from "@/components/clinical/TeachingCardGallery";

/** Учебные постеры FIGO миомы. Тип определяет врач по плоскостям, не картинка. */
export function FigoMyomaTeachingGallery() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-8 sm:px-6">
      <TeachingCardGallery
        headingId="figo-myoma-gallery-title"
        title="Миома матки · FIGO"
        intro="Учебные карточки для сравнения. Тип FIGO уточняют по отношению узла к эндометрию и миометрию в нескольких плоскостях, не по картинке. Не является диагнозом. Интерпретацию выполняет лечащий специалист."
        cards={FIGO_TEACHING_GALLERY}
      />
    </div>
  );
}

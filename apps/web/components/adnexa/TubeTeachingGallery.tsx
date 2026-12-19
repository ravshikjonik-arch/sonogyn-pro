"use client";

import { TUBE_TEACHING_GALLERY } from "@repo/clinical-reference";

import { TeachingCardGallery } from "@/components/clinical/TeachingCardGallery";

/** Учебные карточки маточных труб. Не входят в калькулятор O-RADS. */
export function TubeTeachingGallery() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-8 sm:px-6">
      <TeachingCardGallery
        headingId="tube-teaching-gallery-title"
        title="Маточные трубы"
        intro="Учебные карточки гидросальпинкса и пиосальпинкса. Это трубы, не яичник, и не категория O-RADS. Не является диагнозом. Интерпретацию выполняет лечащий специалист."
        cards={TUBE_TEACHING_GALLERY}
      />
    </div>
  );
}

"use client";

import { UTERUS_TEACHING_GALLERY } from "@repo/clinical-reference";
import { useState } from "react";
import { createPortal } from "react-dom";

/** Учебные карточки эндометрия над калькулятором. Оценку считает калькулятор, не картинка. */
export function EndometriumTeachingGallery() {
  const [openSrc, setOpenSrc] = useState<string | null>(null);
  const open = UTERUS_TEACHING_GALLERY.find((card) => card.src === openSrc) ?? null;

  return (
    <section className="mx-auto w-full max-w-3xl space-y-3" aria-labelledby="endometrium-teaching-gallery-title">
      <div>
        <h2 id="endometrium-teaching-gallery-title" className="text-lg font-black text-[var(--clinical-foreground)]">
          Матка и эндометрий
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">
          Учебные картинки для сравнения. Оценку эндометрия считает калькулятор по введённым признакам, не по картинке.
          Не является диагнозом. Интерпретацию выполняет лечащий специалист.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {UTERUS_TEACHING_GALLERY.map((card) => (
          <button
            key={card.src}
            type="button"
            onClick={() => setOpenSrc(card.src)}
            className="overflow-hidden rounded-xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--clinical-primary)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={card.src} alt={card.title} className="h-auto w-full" />
            <span className="block px-3 py-2 text-sm font-semibold text-[var(--clinical-foreground)]">{card.title}</span>
            {card.note ? (
              <span className="block px-3 pb-2 text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
                {card.note}
              </span>
            ) : null}
          </button>
        ))}
      </div>
      {open
        ? createPortal(
            <div
              className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4"
              role="dialog"
              aria-modal="true"
              aria-label={open.title}
              onClick={() => setOpenSrc(null)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={open.src} alt={open.title} className="max-h-[90vh] max-w-full rounded-lg" />
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}

"use client";

import { getOradsResultTeachingCard, type OradsTreePathStep, type OradsTreeResult } from "@repo/orads-us";
import { useState } from "react";
import { createPortal } from "react-dom";

type Props = {
  path: readonly OradsTreePathStep[];
  result: OradsTreeResult;
  rationale: string;
  management: string;
};

/** Учебная карточка выбранного образования рядом с итогом калькулятора. */
export function OradsResultTeachingCard({ path, result, rationale, management }: Props) {
  const card = getOradsResultTeachingCard(path, result);
  const [open, setOpen] = useState(false);
  if (!card) return null;

  const categoryDiffers = card.typicalCategory !== null && card.typicalCategory !== result.categoryNumber;

  return (
    <section
      className="space-y-3 rounded-xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-3"
      aria-labelledby="orads-result-teaching-card"
      data-e2e-orads-result-card={card.id}
    >
      <div>
        <h3 id="orads-result-teaching-card" className="text-base font-semibold text-[var(--clinical-foreground)]">
          {card.title}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--clinical-foreground)]">
          Итог калькулятора: {result.category}. {rationale} {management}
        </p>
        {categoryDiffers ? (
          <p className="mt-1 text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
            На учебной карточке показан типичный вариант. Категорию для этого случая посчитал калькулятор по вашим
            ответам.
          </p>
        ) : null}
        <p className="mt-1 text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
          Картинка учебная, не снимок пациентки. Категорию O-RADS считает калькулятор по признакам, не по картинке. Не
          является диагнозом. Интерпретацию выполняет лечащий специалист.
        </p>
      </div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block w-full overflow-hidden rounded-lg border border-[var(--clinical-border)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--clinical-primary)]"
        aria-label={`Открыть карточку: ${card.title}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card.src} alt={card.title} className="h-auto w-full" />
      </button>
      {open
        ? createPortal(
            <div
              className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4"
              role="dialog"
              aria-modal="true"
              aria-label={card.title}
              onClick={() => setOpen(false)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={card.src} alt={card.title} className="max-h-[90vh] max-w-full rounded-lg" />
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}

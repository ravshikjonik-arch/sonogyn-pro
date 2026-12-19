"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export type TeachingCardGalleryItem = {
  id: string;
  src: string;
  title: string;
  note?: string;
};

/** Учебные карточки. Картинка не ставит диагноз и не выбирает категорию калькулятора. */
export function TeachingCardGallery({
  title,
  intro,
  cards,
  headingId,
}: {
  title: string;
  intro: string;
  cards: readonly TeachingCardGalleryItem[];
  headingId: string;
}) {
  const [openSrc, setOpenSrc] = useState<string | null>(null);
  const open = cards.find((card) => card.src === openSrc) ?? null;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenSrc(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <section className="space-y-3" aria-labelledby={headingId}>
      <div>
        <h2 id={headingId} className="text-lg font-black text-[var(--clinical-foreground)]">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">{intro}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map((card) => (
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
              <button
                type="button"
                className="absolute right-4 top-4 rounded-full bg-black/70 px-3 py-1 text-sm text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                aria-label="Закрыть карточку"
                onClick={() => setOpenSrc(null)}
              >
                Закрыть
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={open.src}
                alt={open.title}
                className="max-h-[90vh] max-w-full rounded-lg"
                onClick={(event) => event.stopPropagation()}
              />
            </div>,
            document.body,
          )
        : null}
    </section>
  );
}

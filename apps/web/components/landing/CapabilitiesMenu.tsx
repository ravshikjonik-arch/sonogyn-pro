"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import { isCopyrightLockedHref } from "@/lib/copyright/book-content-gate";
import {
  GYNECOLOGY_GROUPS,
  OBSTETRICS_GROUPS,
  ULTRASOUND_GROUPS,
  type DomainHubGroup,
} from "@/lib/nav/domain-hubs";

function visibleGroups(groups: DomainHubGroup[]) {
  return groups
    .map((group) => ({
      ...group,
      cards: group.cards.filter((card) => !isCopyrightLockedHref(card.href)),
    }))
    .filter((group) => group.cards.length > 0);
}

const COLUMNS = [
  { id: "us", title: "УЗИ", href: "/tools/ultrasound", groups: visibleGroups(ULTRASOUND_GROUPS) },
  { id: "ob", title: "Акушер", href: "/tools/obstetrics", groups: visibleGroups(OBSTETRICS_GROUPS) },
  { id: "gyn", title: "Гинеколог", href: "/tools/gynecology", groups: visibleGroups(GYNECOLOGY_GROUPS) },
] as const;

export function CapabilitiesMenu() {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <Button
        ref={buttonRef}
        type="button"
        variant="ghost"
        size="sm"
        className="hidden text-[var(--clinical-foreground)] hover:bg-[var(--clinical-muted)] sm:inline-flex"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        Возможности
      </Button>
      {open
        ? createPortal(
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 bg-[#101116]/45"
            aria-label="Закрыть список"
            onClick={() => setOpen(false)}
          />
          <div
            id={panelId}
            role="dialog"
            aria-label="Возможности платформы"
            className="fixed inset-x-3 top-16 z-50 max-h-[min(72vh,40rem)] overflow-y-auto rounded-2xl border border-[var(--clinical-border)] bg-[var(--bg-secondary)] p-5 text-[var(--clinical-foreground)] shadow-[0_24px_60px_rgba(16,17,22,0.45)] sm:inset-x-6 lg:left-1/2 lg:w-[min(68rem,calc(100vw-3rem))] lg:-translate-x-1/2"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--clinical-primary)]">Выбор</p>
                <p className="mt-1 font-serif text-2xl leading-none">Все возможности</p>
              </div>
              <button
                type="button"
                className="rounded-full border border-[var(--clinical-border)] px-3 py-1 text-sm text-[var(--clinical-foreground-muted)]"
                onClick={() => setOpen(false)}
              >
                Закрыть
              </button>
            </div>
            <div className="mt-5 grid gap-8 lg:grid-cols-3">
              {COLUMNS.map((column) => (
                <section key={column.id} aria-label={column.title}>
                  <Link
                    href={column.href}
                    className="font-serif text-xl text-[var(--clinical-foreground)] hover:text-[var(--clinical-primary)]"
                    onClick={() => setOpen(false)}
                  >
                    {column.title}
                  </Link>
                  <div className="mt-3 space-y-4">
                    {column.groups.map((group) => (
                      <div key={group.title}>
                        <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--clinical-foreground-muted)]">
                          {group.title}
                        </p>
                        <ul className="mt-1.5">
                          {group.cards.map((card) => (
                            <li key={`${group.title}-${card.href}-${card.title}`}>
                              <Link
                                href={card.href}
                                className="block rounded-lg px-2 py-1.5 text-sm hover:bg-[var(--clinical-muted)]"
                                onClick={() => setOpen(false)}
                              >
                                {card.title}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
            <p className="mt-5 text-xs text-[var(--clinical-foreground-muted)]">Справочно, не диагноз.</p>
          </div>
        </>,
          document.body,
        )
        : null}
    </>
  );
}

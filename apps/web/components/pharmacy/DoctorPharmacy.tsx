"use client";

import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import Link from "next/link";

import { Input } from "@/components/ui/input";
import { pharmacyAssistantHref } from "@/lib/pharmacy/pharmacy-brain";
import { rememberPharmacyQuery } from "@/lib/pharmacy/recent-queries";
import {
  CATEGORY_LABELS,
  PREGNANCY_MEDICATIONS,
  PREGNANCY_MEDS_DISCLAIMER,
  type PregnancyMedication,
} from "@repo/medical-calculations";

const RECENT_KEY = "sonogyn.pharmacy.recent";

type GrlsStatus = "active" | "expired" | "unspecified";

type GrlsHit = {
  registrationNumber: string;
  tradeName: string;
  registeredOn: string;
  endsOn: string;
  status: GrlsStatus;
  statusLabel: string;
  registryUrl: string;
};

type GrlsResponse = {
  source: string;
  sourceUrl: string;
  registryUrl: string;
  revision: number;
  createdAt: string;
  count: number;
  note: string;
  items: GrlsHit[];
  active?: GrlsHit[];
  other?: GrlsHit[];
  activeCount?: number;
  otherCount?: number;
  error?: string;
};

const STATUS_COLORS: Record<GrlsStatus, string> = {
  active: "bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100",
  expired: "bg-red-100 text-red-950 dark:bg-red-950 dark:text-red-100",
  unspecified: "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100",
};

function readRecent(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function DoctorPharmacy() {
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [catalog, setCatalog] = useState<GrlsResponse | null>(null);
  const [activeItems, setActiveItems] = useState<GrlsHit[]>([]);
  const [otherItems, setOtherItems] = useState<GrlsHit[]>([]);
  const [otherCount, setOtherCount] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [selectedNumber, setSelectedNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setRecent(readRecent());
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/pharmacy/grls", { signal: controller.signal, credentials: "same-origin" })
      .then(async (response) => {
        const payload = (await response.json()) as GrlsResponse;
        if (!response.ok) throw new Error(payload.error || "Реестр не открылся.");
        setCatalog(payload);
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setError(reason instanceof Error ? reason.message : "Реестр не открылся.");
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setActiveItems([]);
      setOtherItems([]);
      setOtherCount(0);
      setShowAll(false);
      setSelectedNumber("");
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      void fetch(`/api/pharmacy/grls?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
        credentials: "same-origin",
      })
        .then(async (response) => {
          const payload = (await response.json()) as GrlsResponse;
          if (!response.ok) throw new Error(payload.error || "Поиск не выполнился.");
          const active = payload.active ?? payload.items.filter((item) => item.status === "active");
          const other = payload.other ?? payload.items.filter((item) => item.status !== "active");
          setCatalog(payload);
          setActiveItems(active);
          setOtherItems(other);
          setOtherCount(payload.otherCount ?? other.length);
          setShowAll(false);
          setSelectedNumber(active[0]?.registrationNumber ?? "");
          setRecent((prev) => {
            const next = rememberPharmacyQuery(prev, trimmed);
            if (next.join("\n") !== prev.join("\n")) {
              try {
                localStorage.setItem(RECENT_KEY, JSON.stringify(next));
              } catch {
                /* private mode keeps the chips for this visit only */
              }
            }
            return next;
          });
        })
        .catch((reason: unknown) => {
          if (reason instanceof DOMException && reason.name === "AbortError") return;
          setError(reason instanceof Error ? reason.message : "Поиск не выполнился.");
        })
        .finally(() => setLoading(false));
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  const visible = showAll ? [...activeItems, ...otherItems] : activeItems;
  const selected = visible.find((item) => item.registrationNumber === selectedNumber) ?? visible[0] ?? null;
  const note = useMemo(() => (selected ? pregnancyNote(`${query} ${selected.tradeName}`) : null), [query, selected]);
  const updated = catalog ? formatMoscow(catalog.createdAt) : "";

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 lg:px-8" data-e2e-doctor-pharmacy>
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-primary-deep)]">Реестр</p>
        <h1 className="text-3xl font-black tracking-tight">Аптека врача</h1>
        <p className="max-w-2xl text-sm text-[var(--clinical-foreground-muted)]">
          Поиск по открытой выгрузке Государственного реестра лекарственных средств: торговое название или номер
          удостоверения.
        </p>
        {catalog ? (
          <p className="text-xs text-[var(--clinical-foreground-muted)]">
            {catalog.source}. Ревизия {catalog.revision}, {catalog.count.toLocaleString("ru-RU")} удостоверений,
            выгрузка {updated}.
          </p>
        ) : null}
      </header>

      <div className="max-w-xl space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" />
          <Input
            className="pl-10"
            placeholder="Парацетамол, Утрожестан, ЛП-001777"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Поиск в ГРЛС"
          />
        </div>
        {query.trim().length < 2 && recent.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
              Недавние
            </span>
            {recent.map((item) => (
              <button
                key={item}
                type="button"
                className="rounded-full border border-[var(--clinical-border)] bg-[var(--clinical-card)] px-3 py-1 text-sm font-semibold"
                onClick={() => setQuery(item)}
              >
                {item}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {error ? (
        <p className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
          {error}
        </p>
      ) : null}

      {query.trim().length < 2 ? (
        recent.length === 0 ? (
          <p className="text-sm text-[var(--clinical-foreground-muted)]">Введите название или номер удостоверения.</p>
        ) : null
      ) : (
        <div className="space-y-3">
          {otherCount > 0 && !loading ? (
            <button
              type="button"
              className="text-sm font-semibold text-[var(--clinical-primary-deep)] underline"
              onClick={() => {
                if (showAll) {
                  setShowAll(false);
                  setSelectedNumber(activeItems[0]?.registrationNumber ?? "");
                  return;
                }
                setShowAll(true);
                if (!activeItems.some((item) => item.registrationNumber === selectedNumber)) {
                  setSelectedNumber(otherItems[0]?.registrationNumber ?? "");
                }
              }}
            >
              {showAll ? "Только действующие" : `Истёкшие и без даты · ${otherCount.toLocaleString("ru-RU")}`}
            </button>
          ) : null}
          <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
            <ul className="max-h-[32rem] space-y-2 overflow-auto pr-1">
              {loading ? (
                <li className="rounded-2xl border border-dashed border-[var(--clinical-border)] p-4 text-sm text-[var(--clinical-foreground-muted)]">
                  Ищем в выгрузке…
                </li>
              ) : visible.length === 0 ? (
                <li className="rounded-2xl border border-dashed border-[var(--clinical-border)] p-4 text-sm text-[var(--clinical-foreground-muted)]">
                  {otherCount > 0
                    ? "Действующих удостоверений нет."
                    : "В выгрузке нет такого торгового названия или номера."}
                </li>
              ) : (
                visible.map((item) => (
                  <li key={item.registrationNumber}>
                    <button
                      type="button"
                      onClick={() => setSelectedNumber(item.registrationNumber)}
                      className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left ${
                        selected?.registrationNumber === item.registrationNumber
                          ? "border-[var(--clinical-primary)] bg-[var(--clinical-muted)]"
                          : "border-[var(--clinical-border)] bg-[var(--clinical-card)]"
                      }`}
                    >
                      <span>
                        <span className="block font-bold">{item.tradeName}</span>
                        <span className="text-xs text-[var(--clinical-foreground-muted)]">{item.registrationNumber}</span>
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${STATUS_COLORS[item.status]}`}>
                        {item.status === "active" ? "действует" : item.status === "expired" ? "истёк" : "без даты"}
                      </span>
                    </button>
                  </li>
                ))
              )}
            </ul>
            <DrugCard item={selected} note={note} />
          </div>
        </div>
      )}

      <p className="text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
        {catalog?.note} Карточка реестра не заменяет инструкцию и решение врача.
      </p>
    </div>
  );
}

function DrugCard({ item, note }: { item: GrlsHit | null; note: PregnancyMedication | null }) {
  if (!item) {
    return (
      <article className="rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-5 text-sm text-[var(--clinical-foreground-muted)]">
        Выберите удостоверение слева.
      </article>
    );
  }

  return (
    <article
      className="rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-5"
      data-e2e-pharmacy-drug={item.registrationNumber}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-2xl font-black">{item.tradeName}</h2>
        <span className={`rounded-full px-2 py-0.5 text-xs font-black ${STATUS_COLORS[item.status]}`}>
          {item.statusLabel}
        </span>
      </div>
      <p className="mt-1 text-sm text-[var(--clinical-foreground-muted)]">{item.registrationNumber}</p>
      <dl className="mt-4 space-y-3 text-sm">
        <div>
          <dt className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
            Дата регистрации
          </dt>
          <dd className="mt-1">{item.registeredOn || "в выгрузке не указана"}</dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
            Окончание удостоверения
          </dt>
          <dd className="mt-1">{item.endsOn && item.endsOn !== "-" ? item.endsOn : "в выгрузке не указано"}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-col items-start gap-2">
        <Link
          className="text-sm font-semibold text-[var(--clinical-primary-deep)] underline"
          href={pharmacyAssistantHref(item)}
        >
          Спросить помощника: можно ли при беременности
        </Link>
        <a
          className="text-sm font-semibold text-[var(--clinical-primary-deep)] underline"
          href={item.registryUrl}
          target="_blank"
          rel="noreferrer"
        >
          Открыть поиск этого номера в ГРЛС
        </a>
      </div>
      {note ? <PregnancyNote item={note} /> : null}
    </article>
  );
}

function PregnancyNote({ item }: { item: PregnancyMedication }) {
  return (
    <section className="mt-5 rounded-2xl border border-dashed border-[var(--clinical-border)] p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
        Заметка по беременности
      </p>
      <p className="mt-1 text-sm font-semibold">{CATEGORY_LABELS[item.category]}</p>
      <p className="mt-2 text-sm">{item.trimesterNotes}</p>
      <p className="mt-2 text-sm">{item.summary}</p>
      {item.alternatives ? <p className="mt-2 text-sm font-semibold">{item.alternatives}</p> : null}
      <p className="mt-3 text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">{PREGNANCY_MEDS_DISCLAIMER}</p>
    </section>
  );
}

function pregnancyNote(text: string): PregnancyMedication | null {
  const haystack = text.toLowerCase().replace(/ё/g, "е");
  return (
    PREGNANCY_MEDICATIONS.find((item) =>
      [item.nameRu, item.name, ...item.searchTerms].some((term) => {
        const needle = term.toLowerCase().replace(/ё/g, "е");
        return needle.length >= 5 && haystack.includes(needle);
      }),
    ) ?? null
  );
}

function formatMoscow(iso: string): string {
  const date = new Date(iso.replace(/(\.\d{3})\d+/, "$1"));
  if (Number.isNaN(date.getTime())) return iso;
  return `${new Intl.DateTimeFormat("ru-RU", {
    timeZone: "Europe/Moscow",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date)} (Москва)`;
}

"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import Link from "next/link";

import { useAuth } from "@/app/providers";
import { Input } from "@/components/ui/input";
import { EXTRACT_ABSENT_FIELDS, EXTRACT_ABSENT_LINE, EXTRACT_GAP_SOURCE } from "@/lib/pharmacy/absent-fields";
import { normalizeGrlsQuery } from "@/lib/pharmacy/grls-search";
import { pharmacyAssistantHref } from "@/lib/pharmacy/pharmacy-brain";
import { rememberPharmacyQuery } from "@/lib/pharmacy/recent-queries";

import { pharmacyControlClass, PharmacyChrome } from "./PharmacyChrome";
import { PilotMonographList } from "./PilotMonographList";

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

type Comparison = {
  tradeName: string;
  tradeNameNormalized: string;
  total: number;
  shown: GrlsHit[];
  interchangeable: false;
  innInExtract: false;
  note: string;
};

type GrlsResponse = {
  source: string;
  sourceUrl: string;
  revision: number;
  createdAt: string;
  count: number;
  note: string;
  items: GrlsHit[];
  active?: GrlsHit[];
  other?: GrlsHit[];
  activeCount?: number;
  otherCount?: number;
  counts?: { active: number; expired: number; unspecified: number };
  suggestions?: GrlsHit[];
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
  const { user, ready } = useAuth();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"active" | "expired" | "unspecified" | "all">("active");
  const [recent, setRecent] = useState<string[]>([]);
  const [catalog, setCatalog] = useState<GrlsResponse | null>(null);
  const [activeItems, setActiveItems] = useState<GrlsHit[]>([]);
  const [otherItems, setOtherItems] = useState<GrlsHit[]>([]);
  const [suggestions, setSuggestions] = useState<GrlsHit[]>([]);
  const [counts, setCounts] = useState({ active: 0, expired: 0, unspecified: 0 });
  const [selectedNumber, setSelectedNumber] = useState("");
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [canSaveState, setCanSaveState] = useState(false);
  const [stateNote, setStateNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setRecent(readRecent());
  }, []);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    void fetch("/api/pharmacy/state", { credentials: "same-origin" })
      .then(async (response) => {
        if (cancelled || !response.ok) return;
        const payload = (await response.json()) as { items?: Array<{ registration_number: string; kind: string }> };
        const next = new Set(
          (payload.items ?? []).filter((item) => item.kind === "favorite").map((item) => item.registration_number),
        );
        setFavorites(next);
        setCanSaveState(Boolean(user));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [ready, user]);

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
      setSuggestions([]);
      setCounts({ active: 0, expired: 0, unspecified: 0 });
      setSelectedNumber("");
      setComparison(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ q: trimmed });
      if (statusFilter !== "all") params.set("status", statusFilter);
      void fetch(`/api/pharmacy/grls?${params.toString()}`, {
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
          setSuggestions(payload.suggestions ?? []);
          setCounts(payload.counts ?? { active: 0, expired: 0, unspecified: 0 });
          const visibleNow = statusFilter === "all" ? [...active, ...other] : statusFilter === "active" ? active : other;
          setSelectedNumber(visibleNow[0]?.registrationNumber ?? "");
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
  }, [query, statusFilter]);

  const visible = statusFilter === "all" ? [...activeItems, ...otherItems] : statusFilter === "active" ? activeItems : otherItems;
  const selected = visible.find((item) => item.registrationNumber === selectedNumber) ?? visible[0] ?? null;
  const updated = catalog ? formatMoscow(catalog.createdAt) : "";

  useEffect(() => {
    if (!selected) {
      setComparison(null);
      return;
    }
    const expected = normalizeGrlsQuery(selected.tradeName);
    const controller = new AbortController();
    void fetch(`/api/pharmacy/grls?compareName=${encodeURIComponent(selected.tradeName)}`, {
      signal: controller.signal,
      credentials: "same-origin",
    })
      .then(async (response) => {
        const payload = (await response.json()) as { comparison?: Comparison | null };
        if (!response.ok) return;
        if (payload.comparison && payload.comparison.tradeNameNormalized !== expected) return;
        setComparison(payload.comparison ?? null);
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setComparison(null);
      });
    if (canSaveState) {
      void fetch("/api/pharmacy/state", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ registrationNumber: selected.registrationNumber, kind: "recent" }),
      }).catch(() => undefined);
    }
    return () => controller.abort();
  }, [selected, canSaveState]);

  async function toggleFavorite(registrationNumber: string) {
    const favorite = favorites.has(registrationNumber);
    const response = await fetch(
      favorite
        ? `/api/pharmacy/state?registrationNumber=${encodeURIComponent(registrationNumber)}&kind=favorite`
        : "/api/pharmacy/state",
      favorite
        ? { method: "DELETE", credentials: "same-origin" }
        : {
            method: "POST",
            credentials: "same-origin",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ registrationNumber, kind: "favorite" }),
          },
    );
    if (response.status === 401) {
      setStateNote("Избранное пишется только в учётную запись врача.");
      return;
    }
    if (!response.ok) {
      setStateNote("Избранное сейчас не сохранилось.");
      return;
    }
    setStateNote("");
    setFavorites((current) => {
      const next = new Set(current);
      if (favorite) next.delete(registrationNumber);
      else next.add(registrationNumber);
      return next;
    });
  }

  return (
    <PharmacyChrome>
      {catalog ? (
        <p className="min-w-0 break-words text-xs text-[var(--clinical-foreground-muted)] [overflow-wrap:anywhere]">
          {catalog.source}. Ревизия {catalog.revision}, {catalog.count.toLocaleString("ru-RU")} удостоверений, выгрузка{" "}
          {updated}.
        </p>
      ) : null}

      <div className="min-w-0 max-w-xl space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-50" aria-hidden />
          <Input
            className="min-w-0 max-w-full pl-10"
            placeholder="Парацетамол, Утрожестан, ЛП-001777"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Поиск в ГРЛС"
            role="combobox"
            aria-expanded={suggestions.length > 0}
            aria-controls={suggestions.length > 0 ? "pharmacy-suggestions" : undefined}
          />
        </div>
        <label className="block text-sm font-semibold">
          Статус удостоверения
          <select
            className={`${pharmacyControlClass} mt-1 w-full min-w-0 max-w-full rounded-[var(--radius-control)] border border-[var(--clinical-border)] bg-[var(--clinical-card)] px-3 py-2 text-sm`}
            value={statusFilter}
            aria-label="Статус удостоверения"
            onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
          >
            <option value="active">Действующие{counts.active ? ` · ${counts.active}` : ""}</option>
            <option value="expired">Истёкшие{counts.expired ? ` · ${counts.expired}` : ""}</option>
            <option value="unspecified">Без даты{counts.unspecified ? ` · ${counts.unspecified}` : ""}</option>
            <option value="all">Все статусы</option>
          </select>
        </label>
        {suggestions.length > 0 ? (
          <ul id="pharmacy-suggestions" role="listbox" aria-label="Подсказки торговых названий" className="flex flex-wrap gap-2">
            {suggestions.map((item) => (
              <li key={item.tradeName}>
                <button
                  type="button"
                  role="option"
                  aria-selected={normalizeGrlsQuery(item.tradeName) === normalizeGrlsQuery(query)}
                  className={`${pharmacyControlClass} rounded-full border border-[var(--clinical-border)] bg-[var(--clinical-card)] px-3 py-1 text-sm font-semibold`}
                  onClick={() => setQuery(item.tradeName)}
                >
                  {item.tradeName}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {query.trim().length < 2 && recent.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">Недавние</span>
            {recent.map((item) => (
              <button
                key={item}
                type="button"
                className={`${pharmacyControlClass} rounded-full border border-[var(--clinical-border)] bg-[var(--clinical-card)] px-3 py-1 text-sm font-semibold`}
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
      {stateNote ? <p className="text-sm text-[var(--clinical-foreground-muted)]">{stateNote}</p> : null}

      {query.trim().length < 2 ? (
        recent.length === 0 ? (
          <p className="text-sm text-[var(--clinical-foreground-muted)]">Введите название или номер удостоверения.</p>
        ) : null
      ) : (
        <div className="min-w-0 max-w-full space-y-4">
        <PilotMonographList query={query} />
        <div className="grid min-w-0 max-w-full gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <ul className="min-w-0 max-h-[32rem] max-w-full space-y-2 overflow-auto pr-1">
            {loading ? (
              <li className="rounded-2xl border border-dashed border-[var(--clinical-border)] p-4 text-sm text-[var(--clinical-foreground-muted)]">
                Ищем в выгрузке…
              </li>
            ) : visible.length === 0 ? (
              <li className="rounded-2xl border border-dashed border-[var(--clinical-border)] p-4 text-sm text-[var(--clinical-foreground-muted)]">
                В выгрузке нет такого торгового названия или номера с выбранным статусом.
              </li>
            ) : (
              visible.map((item) => (
                <li key={item.registrationNumber}>
                  <button
                    type="button"
                    onClick={() => setSelectedNumber(item.registrationNumber)}
                    className={`${pharmacyControlClass} flex w-full min-w-0 items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-left ${
                      selected?.registrationNumber === item.registrationNumber
                        ? "border-[var(--clinical-primary)] bg-[var(--clinical-muted)]"
                        : "border-[var(--clinical-border)] bg-[var(--clinical-card)]"
                    }`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-bold">{item.tradeName}</span>
                      <span className="block text-xs text-[var(--clinical-foreground-muted)] [overflow-wrap:anywhere]">
                        {item.registrationNumber}
                      </span>
                    </span>
                    <span className={`shrink-0 whitespace-normal rounded-full px-2 py-0.5 text-center text-[10px] font-black ${STATUS_COLORS[item.status]}`}>
                      {item.status === "active" ? "действует" : item.status === "expired" ? "истёк" : "без даты"}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
          <DrugCard
            item={selected}
            comparison={comparison}
            favorite={selected ? favorites.has(selected.registrationNumber) : false}
            onToggleFavorite={toggleFavorite}
          />
        </div>
        </div>
      )}

      <p className="break-words text-xs leading-relaxed text-[var(--clinical-foreground-muted)] [overflow-wrap:anywhere]">{catalog?.note}</p>
    </PharmacyChrome>
  );
}

function DrugCard({
  item,
  comparison,
  favorite,
  onToggleFavorite,
}: {
  item: GrlsHit | null;
  comparison: Comparison | null;
  favorite: boolean;
  onToggleFavorite: (registrationNumber: string) => void;
}) {
  if (!item) {
    return (
      <article className="min-w-0 max-w-full rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-5 text-sm text-[var(--clinical-foreground-muted)]">
        Выберите удостоверение слева.
      </article>
    );
  }

  const sameName = comparison?.tradeNameNormalized === normalizeGrlsQuery(item.tradeName);

  return (
    <article
      className="min-w-0 max-w-full rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-5"
      data-e2e-pharmacy-drug={item.registrationNumber}
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="min-w-0 break-words text-2xl font-black [overflow-wrap:anywhere]">{item.tradeName}</h2>
        <span className={`max-w-full whitespace-normal break-words rounded-full px-2 py-0.5 text-xs font-black ${STATUS_COLORS[item.status]}`}>
          {item.statusLabel}
        </span>
      </div>
      <p className="mt-1 text-sm text-[var(--clinical-foreground-muted)] [overflow-wrap:anywhere]">{item.registrationNumber}</p>
      <dl className="mt-4 space-y-3 text-sm">
        <Field label="Дата регистрации" value={item.registeredOn || "в выгрузке не указана"} />
        <Field label="Окончание удостоверения" value={item.endsOn && item.endsOn !== "-" ? item.endsOn : "в выгрузке не указано"} />
      </dl>
      <section className="mt-4" aria-label="Поля, которых нет в локальной базе" data-e2e-pharmacy-absent>
        <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">В локальной базе нет</h3>
        <ul className="mt-2 space-y-1 text-sm">
          {EXTRACT_ABSENT_FIELDS.map((field) => (
            <li key={field.key}>
              {field.label}: {EXTRACT_ABSENT_LINE}. Источник пропуска: {EXTRACT_GAP_SOURCE}.
            </li>
          ))}
        </ul>
      </section>
      <div className="mt-4 flex flex-col items-start gap-2">
        <button
          type="button"
          className={`${pharmacyControlClass} text-sm font-semibold text-[var(--clinical-primary-deep)] underline`}
          aria-pressed={favorite}
          onClick={() => onToggleFavorite(item.registrationNumber)}
        >
          {favorite ? "В избранном" : "В избранное"}
        </button>
        <Link className="text-sm font-semibold text-[var(--clinical-primary-deep)] underline" href={pharmacyAssistantHref(item)}>
          Спросить помощника: можно ли при беременности
        </Link>
        <Link
          className="text-sm font-semibold text-[var(--clinical-primary-deep)] underline"
          href={`/tools/pharmacy/pharmacist?registration=${encodeURIComponent(item.registrationNumber)}&trade=${encodeURIComponent(item.tradeName)}`}
        >
          Спросить фармацевта по этой карточке
        </Link>
        <a className="text-sm font-semibold text-[var(--clinical-primary-deep)] underline" href={item.registryUrl} target="_blank" rel="noreferrer">
          Открыть поиск этого номера в ГРЛС
        </a>
      </div>
      {sameName && comparison ? <ComparisonTable comparison={comparison} /> : null}
    </article>
  );
}

function ComparisonTable({ comparison }: { comparison: Comparison }) {
  return (
    <section className="mt-5 space-y-2" aria-label="Сравнение удостоверений с тем же названием">
      <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
        То же торговое название · {comparison.total.toLocaleString("ru-RU")}
      </h3>
      <p className="text-sm">{comparison.note}</p>
      <p className="text-xs text-[var(--clinical-foreground-muted)]">
        Взаимозаменяемость: нет данных. МНН в выгрузке: {comparison.innInExtract ? "есть" : "нет"}.
      </p>
      <div className="min-w-0 max-w-full">
        <table className="w-full table-fixed text-left text-sm sm:table-auto">
          <caption className="sr-only">Номер, даты и статус удостоверений с одним торговым названием</caption>
          <thead>
            <tr className="text-xs uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
              <th className="py-1 pr-3 font-bold">Номер</th>
              <th className="py-1 pr-3 font-bold">Регистрация</th>
              <th className="py-1 pr-3 font-bold">Окончание</th>
              <th className="py-1 font-bold">Статус</th>
            </tr>
          </thead>
          <tbody>
            {comparison.shown.map((row) => (
              <tr key={row.registrationNumber} className="border-t border-[var(--clinical-border)]">
                <td className="py-1 pr-3 align-top [overflow-wrap:anywhere]">{row.registrationNumber}</td>
                <td className="py-1 pr-3 align-top">{row.registeredOn || "—"}</td>
                <td className="py-1 pr-3 align-top">{row.endsOn && row.endsOn !== "-" ? row.endsOn : "—"}</td>
                <td className="py-1 align-top [overflow-wrap:anywhere]">{row.statusLabel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {comparison.total > comparison.shown.length ? (
        <p className="text-xs text-[var(--clinical-foreground-muted)]">
          В таблице первые {comparison.shown.length} из {comparison.total}.
        </p>
      ) : null}
    </section>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">{label}</dt>
      <dd className="mt-1">{value}</dd>
    </div>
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

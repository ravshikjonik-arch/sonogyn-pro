"use client";

import { ExternalLink, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";

import { OfficialLawText } from "./OfficialLawText";
import {
  RF_LAWS,
  ZAKONY_RF_CATEGORIES,
  formatLawDate,
  lawMatchesCategory,
  searchLaws,
  zakonCategoryLabel,
  type RfLaw,
  type ZakonCategoryFilter,
} from "./laws";

export function ZakonyRfCatalog() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ZakonCategoryFilter>("all");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const shownRef = useRef<HTMLElement | null>(null);

  const laws = useMemo(() => searchLaws(RF_LAWS, query, category), [query, category]);
  const searching = query.trim().length > 0;
  const picked = laws.find((law) => law.id === pickedId) ?? null;
  const shown = searching ? (picked ?? laws[0] ?? null) : picked;

  useEffect(() => {
    if (!pickedId) return;
    shownRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [pickedId]);

  function pick(id: string) {
    setPickedId(id);
  }

  const shelves = ZAKONY_RF_CATEGORIES.filter(
    (item) => category === "all" || category === item.id,
  )
    .map((item) => ({
      ...item,
      items: laws.filter((law) => lawMatchesCategory(law, item.id)),
    }))
    .filter((shelf) => shelf.items.length > 0);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 lg:px-8">
      <header className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--clinical-primary-deep)]">
          Справочник
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">
          Законы РФ
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">
          Найдите закон по номеру или словам. Текст откроется на этой странице: его присылает
          официальный портал, мы его не переписываем. Это справочник, не юридическое заключение.
        </p>
      </header>

      <div className="space-y-3">
        <label htmlFor="zakony-search" className="block space-y-2">
          <span className="text-sm font-medium text-slate-950 dark:text-white">Найти закон</span>
          <span className="relative block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--clinical-foreground-muted)]"
              aria-hidden
            />
            <Input
              id="zakony-search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPickedId(null);
              }}
              placeholder="Номер или слова: 323, персональные данные, лицензия"
              className="pl-9"
              autoComplete="off"
            />
          </span>
        </label>
        {searching ? (
          <p className="text-sm text-[var(--clinical-foreground-muted)]" aria-live="polite">
            {laws.length === 0
              ? "Ничего не найдено. Измените запрос или категорию."
              : `Найдено: ${laws.length}`}
          </p>
        ) : null}
        {searching && shown ? <LawView law={shown} panelRef={shownRef} /> : null}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Категории законов">
          <CategoryChip active={category === "all"} onClick={() => setCategory("all")} label="Все" />
          {ZAKONY_RF_CATEGORIES.map((item) => (
            <CategoryChip
              key={item.id}
              active={category === item.id}
              onClick={() => setCategory(category === item.id ? "all" : item.id)}
              label={item.label}
            />
          ))}
        </div>
      </div>

      {searching ? null : (
        <p className="text-sm text-[var(--clinical-foreground-muted)]">Документов: {laws.length}</p>
      )}

      {!searching && shown ? <LawView law={shown} panelRef={shownRef} /> : null}

      {laws.length === 0 ? null : searching ? (
        <ul className="grid gap-3 md:grid-cols-2" aria-label="Результаты поиска">
          {laws.map((law) => (
            <li key={law.id}>
              <LawPick
                law={law}
                active={shown?.id === law.id}
                onPick={() => pick(law.id)}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="space-y-8">
          {shelves.map((shelf) => (
            <section key={shelf.id} aria-labelledby={`shelf-${shelf.id}`} className="space-y-3">
              <h2
                id={`shelf-${shelf.id}`}
                className="text-lg font-semibold text-slate-950 dark:text-white"
              >
                {shelf.label}
              </h2>
              <ul className="grid gap-3 md:grid-cols-2">
                {shelf.items.map((law) => (
                  <li key={`${shelf.id}-${law.id}`}>
                    <LawPick
                      law={law}
                      active={shown?.id === law.id}
                      onPick={() => pick(law.id)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function LawView({
  law,
  panelRef,
}: {
  law: RfLaw;
  panelRef: RefObject<HTMLElement | null>;
}) {
  return (
    <section
      ref={panelRef}
      aria-label="Показанный закон"
      className="rounded-2xl border border-[var(--clinical-primary)] bg-[var(--clinical-card)] p-5"
    >
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--clinical-primary-deep)]">
        Показан закон
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge variant="default">{law.number}</Badge>
        <span className="text-sm text-[var(--clinical-foreground-muted)]">
          от {formatLawDate(law.adoptedOn)}
        </span>
      </div>
      <h2 className="mt-3 text-2xl font-semibold leading-snug text-slate-950 dark:text-white">
        {law.title}
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">
        {law.summary}
      </p>
      <p className="mt-2 text-xs text-[var(--clinical-foreground-muted)]">
        {zakonCategoryLabel(law.category)}
      </p>
      <OfficialLawText lawId={law.id} />
      <a
        href={law.sourceUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[var(--clinical-primary-deep)] underline underline-offset-2"
      >
        Карточка закона на pravo.gov.ru
        <ExternalLink className="h-4 w-4" aria-hidden />
      </a>
    </section>
  );
}

function LawPick({
  law,
  active,
  onPick,
}: {
  law: RfLaw;
  active: boolean;
  onPick: () => void;
}) {
  return (
    <button type="button" onClick={onPick} className="h-full w-full text-left" aria-pressed={active}>
      <Card className={cn("h-full", active && "border-[var(--clinical-primary)]")}>
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">{law.number}</Badge>
            <span className="text-xs text-[var(--clinical-foreground-muted)]">
              от {formatLawDate(law.adoptedOn)}
            </span>
          </div>
          <CardTitle className="text-base leading-snug">{law.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">{law.summary}</p>
        </CardContent>
      </Card>
    </button>
  );
}

function CategoryChip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full border px-3 py-1.5 text-left text-xs font-medium",
        active
          ? "border-[var(--clinical-primary)] bg-[var(--clinical-primary-muted)] text-[var(--clinical-primary-deep)]"
          : "border-[var(--clinical-border)] text-[var(--clinical-foreground-muted)]",
      )}
    >
      {label}
    </button>
  );
}

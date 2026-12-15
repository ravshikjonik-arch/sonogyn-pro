"use client";

import { ExternalLink, Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils/cn";

import {
  RF_LAWS,
  ZAKONY_RF_CATEGORIES,
  formatLawDate,
  searchLaws,
  zakonCategoryLabel,
  type ZakonCategoryFilter,
} from "./laws";

export function ZakonyRfCatalog() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ZakonCategoryFilter>("all");

  const laws = useMemo(() => searchLaws(RF_LAWS, query, category), [query, category]);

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
          Федеральные законы по здравоохранению, документам и цифровой медицине. Это справочник,
          не юридическое заключение. Текст закона на сайте не хранится: откройте карточку на
          pravo.gov.ru и посмотрите редакцию там.
        </p>
      </header>

      <div className="space-y-3">
        <label className="relative block">
          <span className="sr-only">Поиск по номеру или названию закона</span>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--clinical-foreground-muted)]"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Номер или название: 323, персональные данные"
            className="pl-9"
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Категории законов">
          <CategoryChip
            active={category === "all"}
            onClick={() => setCategory("all")}
            label="Все"
          />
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

      <p className="text-sm text-[var(--clinical-foreground-muted)]">
        {laws.length === 0 ? "Ничего не найдено. Измените запрос или категорию." : `Документов: ${laws.length}`}
      </p>

      <ul className="grid gap-4 md:grid-cols-2">
        {laws.map((law) => (
          <li key={law.id}>
            <Card className="h-full">
              <CardHeader className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">{law.number}</Badge>
                  <span className="text-xs text-[var(--clinical-foreground-muted)]">
                    от {formatLawDate(law.adoptedOn)}
                  </span>
                </div>
                <CardTitle className="text-lg leading-snug">{law.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">
                  {law.summary}
                </p>
                <p className="text-xs text-[var(--clinical-foreground-muted)]">
                  {zakonCategoryLabel(law.category)}
                </p>
                <a
                  href={law.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[var(--clinical-primary-deep)] underline underline-offset-2"
                >
                  Текст на pravo.gov.ru
                  <ExternalLink className="h-4 w-4" aria-hidden />
                </a>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </div>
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

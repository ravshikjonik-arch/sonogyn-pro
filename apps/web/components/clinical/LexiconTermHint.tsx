"use client";

import { Info } from "lucide-react";
import { useCallback, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type LexiconResponse =
  | { found: false; query: string }
  | {
      found: true;
      topic?: string;
      excerpt: string;
      citation?: string | { organization?: string; document?: string; status?: string };
      lexiconVersion?: string;
      disclaimer?: string;
    };

type Props = {
  /** Поисковый запрос для GET /api/ai/lexicon/term */
  query: string;
  /** Доступное имя кнопки */
  ariaLabel?: string;
  className?: string;
};

/** Кнопка «i» — краткая выдержка из единого лексикона (не диагноз). */
export function LexiconTermHint({ query, ariaLabel = "Справка по термину из лексикона", className }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LexiconResponse | null>(null);

  const load = useCallback(async () => {
    if (data && "found" in data) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/ai/lexicon/term?q=${encodeURIComponent(query)}`);
      if (!res.ok) {
        setError("Не удалось загрузить справку");
        return;
      }
      const json = (await res.json()) as LexiconResponse;
      setData(json);
    } catch {
      setError("Сеть недоступна");
    } finally {
      setLoading(false);
    }
  }, [data, query]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) void load();
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={className ?? "h-8 w-8 shrink-0 rounded-full text-[var(--clinical-primary-deep)]"}
          aria-label={ariaLabel}
        >
          <Info className="h-4 w-4" aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{ariaLabel}</DialogTitle>
          <DialogDescription className="text-left text-xs text-[var(--clinical-foreground-muted)]">
            Единый лексикон УЗИ · справочно, решение за врачом
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-[4rem] text-sm leading-relaxed text-[var(--clinical-foreground)]">
          {loading ? <p className="text-[var(--clinical-foreground-muted)]">Загрузка…</p> : null}
          {error ? <p className="text-red-700 dark:text-red-400">{error}</p> : null}
          {!loading && !error && data && !data.found ? (
            <p className="text-[var(--clinical-foreground-muted)]">Термин не найден в лексиконе.</p>
          ) : null}
          {!loading && !error && data && data.found ? (
            <div className="space-y-2">
              {data.topic ? <p className="text-xs font-bold text-[var(--clinical-primary-deep)]">{data.topic}</p> : null}
              <p>{data.excerpt}</p>
              {data.citation ? (
                <p className="text-[11px] text-[var(--clinical-foreground-muted)]">
                  {typeof data.citation === "string"
                    ? data.citation
                    : [data.citation.organization, data.citation.document].filter(Boolean).join(" · ")}
                </p>
              ) : null}
              {data.disclaimer ? (
                <p className="text-[11px] italic text-[var(--clinical-foreground-muted)]">{data.disclaimer}</p>
              ) : null}
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
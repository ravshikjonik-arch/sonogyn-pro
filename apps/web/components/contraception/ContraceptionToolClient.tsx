"use client";

import {
  AlertCircle,
  Brain,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Pill,
  Search,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";

import { ClinicalCdssDisclaimer } from "@/components/clinical/ClinicalCdssDisclaimer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils/cn";

interface ConditionBrief {
  id: string;
  name: string;
  summary: string;
}
interface Row {
  methodId: string;
  methodName: string;
  start: number;
  cont: number;
  note?: string;
}
interface LookupResult {
  conditionName: string;
  summary: string;
  rows: Row[];
  attribution: { organization: string; document: string; year: number };
  disclaimer: string;
}
interface PregnancyResult {
  excluded: boolean;
  matchedCriteria: string[];
  criteria: Array<{ id: string; text: string }>;
  attribution: string;
  disclaimer: string;
}
interface MissedResult {
  steps: string[];
  backupDays: number;
  considerEc: boolean;
  attribution: string;
  disclaimer: string;
}

const MEC_BADGE: Record<number, string> = {
  1: "bg-emerald-100 text-emerald-950 ring-emerald-300/60 dark:bg-emerald-950 dark:text-emerald-100 dark:ring-emerald-700/50",
  2: "bg-amber-100 text-amber-950 ring-amber-300/60 dark:bg-amber-950 dark:text-amber-100 dark:ring-amber-700/50",
  3: "bg-orange-100 text-orange-950 ring-orange-300/60 dark:bg-orange-950 dark:text-orange-100 dark:ring-orange-700/50",
  4: "bg-red-100 text-red-950 ring-red-300/60 dark:bg-red-950 dark:text-red-100 dark:ring-red-700/50",
};

const SPR_CRITERIA: Array<{ id: string; text: string }> = [
  { id: "c1", text: "Нормальная менструация началась в течение последних 7 дней" },
  { id: "c2", text: "Половых контактов не было после начала последней нормальной менструации" },
  { id: "c3", text: "После родов прошло менее 4 недель" },
  {
    id: "c4",
    text: "Последние 6 месяцев — исключительно грудное вскармливание с полной аменореей, роды менее 6 месяцев назад",
  },
  { id: "c5", text: "После аборта/выкидыша прошло менее 7 дней" },
  { id: "c6", text: "В пременопаузе с полной аменореей ≥6 месяцев (беременность ранее исключалась тестом)" },
];

function MecCategoryBadge({ value, legendText }: { value: number; legendText?: string }) {
  const spoken = legendText ? `Категория ${value}: ${legendText}` : `Категория MEC ${value}`;
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={cn(
          "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-black ring-1 ring-inset",
          MEC_BADGE[value] ?? "bg-[var(--clinical-muted)] text-[var(--clinical-foreground)]",
        )}
        aria-hidden
      >
        {value}
      </span>
      <span className="sr-only">{spoken}</span>
    </span>
  );
}

function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("animate-spin motion-reduce:animate-none", className)} aria-hidden />;
}

export function ContraceptionToolClient() {
  const conditionHeadingId = useId();
  const resultPanelId = useId();
  const resultRegionRef = useRef<HTMLDivElement>(null);

  const [conditions, setConditions] = useState<ConditionBrief[]>([]);
  const [legend, setLegend] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [pregnancy, setPregnancy] = useState<PregnancyResult | null>(null);
  const [missed, setMissed] = useState(1);
  const [missedResult, setMissedResult] = useState<MissedResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [loadingLookup, setLoadingLookup] = useState(false);
  const [loadingPregnancy, setLoadingPregnancy] = useState(false);
  const [loadingMissed, setLoadingMissed] = useState(false);
  const [conditionQuery, setConditionQuery] = useState("");

  const filteredConditions = useMemo(() => {
    const q = conditionQuery.trim().toLowerCase();
    if (!q) return conditions;
    return conditions.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q),
    );
  }, [conditionQuery, conditions]);

  const lookup = useCallback(async (conditionId: string) => {
    setSelected(conditionId);
    setResult(null);
    setError(null);
    setLoadingLookup(true);
    try {
      const r = await fetch("/api/contraception", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "lookup", conditionId }),
      });
      if (!r.ok) throw new Error("ошибка");
      const data = (await r.json()) as LookupResult;
      setResult(data);
      requestAnimationFrame(() => resultRegionRef.current?.focus());
    } catch {
      setError("Не удалось получить категории");
    } finally {
      setLoadingLookup(false);
    }
  }, []);

  useEffect(() => {
    setLoadingCatalog(true);
    fetch("/api/contraception")
      .then((r) => r.json())
      .then((d: { conditions: ConditionBrief[]; legend: Record<string, string> }) => {
        setConditions(d.conditions ?? []);
        setLegend(d.legend ?? {});
        const first = d.conditions?.[0]?.id;
        if (first) void lookup(first);
      })
      .catch(() => setError("Справочник недоступен"))
      .finally(() => setLoadingCatalog(false));
  }, [lookup]);

  const runPregnancy = async () => {
    setPregnancy(null);
    setLoadingPregnancy(true);
    setError(null);
    try {
      const r = await fetch("/api/contraception", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "pregnancyCheck", answers }),
      });
      setPregnancy((await r.json()) as PregnancyResult);
    } catch {
      setError("Не удалось выполнить чеклист");
    } finally {
      setLoadingPregnancy(false);
    }
  };

  const runMissed = async () => {
    setMissedResult(null);
    setLoadingMissed(true);
    setError(null);
    try {
      const r = await fetch("/api/contraception", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "missedCoc", missed }),
      });
      setMissedResult((await r.json()) as MissedResult);
    } catch {
      setError("Не удалось выполнить расчёт");
    } finally {
      setLoadingMissed(false);
    }
  };

  const legendFor = (n: number) => legend[String(n)];

  return (
    <main
      id="contraception-tool"
      className="mx-auto max-w-5xl space-y-6 px-4 py-8 pb-16 lg:px-8"
      data-e2e-contraception
    >
      <header className="space-y-3">
        <Link
          href="/tools/gynecology"
          className="text-sm font-medium text-[var(--clinical-foreground-muted)] hover:text-[var(--clinical-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--clinical-primary)] rounded-sm"
        >
          ← Гинекология
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-primary-deep)]">
              Справочник. Не диагноз.
            </p>
            <h1 className="text-3xl font-black tracking-tight text-[var(--clinical-foreground)]">
              Контрацепция
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">
              Шкала MEC: категории приемлемости «метод × состояние» (начало и продолжение). SPR:
              исключение беременности и пропуск КОК. Категорию выставляет врач — не диагноз.
            </p>
          </div>
          <Button variant="secondary" size="sm" asChild className="shrink-0">
            <Link href="/ai/consultants/brain" className="gap-2">
              <Brain className="h-4 w-4" aria-hidden />
              Спросить мозг
            </Link>
          </Button>
        </div>
      </header>

      <nav
        aria-label="Быстрые ссылки приёма"
        className="grid gap-2 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-muted)]/25 p-3 sm:grid-cols-3"
      >
        <QuickLink href="/tools/calc/appointment" icon={ClipboardList} title="Стол приёма" subtitle="Частые расчёты" />
        <QuickLink href="/tools/refs/ambulatory-intake" icon={ShieldCheck} title="Чек-лист АГ" subtitle="Сценарий приёма" />
        <QuickLink href="/tools/pharmacy" icon={Pill} title="Аптека врача" subtitle="Реестр ГРЛС" />
      </nav>

      {error ? <ErrorBanner message={error} onDismiss={() => setError(null)} /> : null}

      <Tabs defaultValue="mec" className="space-y-4">
        <TabsList
          className="sticky top-[var(--clinical-header-offset,0px)] z-10 grid h-auto w-full max-w-lg grid-cols-2 border border-[var(--clinical-border)] bg-[var(--clinical-card)]/95 p-1 shadow-sm backdrop-blur-md motion-reduce:backdrop-blur-none supports-[backdrop-filter]:bg-[var(--clinical-card)]/80"
          aria-label="Разделы модуля контрацепции"
        >
          <TabsTrigger value="mec" className="gap-2 py-2.5">
            <ShieldCheck className="h-4 w-4" aria-hidden />
            MEC · по состоянию
          </TabsTrigger>
          <TabsTrigger value="spr" className="gap-2 py-2.5">
            <Pill className="h-4 w-4" aria-hidden />
            SPR-инструменты
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mec" className="mt-0 space-y-4 focus-visible:outline-none">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:items-start">
            <fieldset className="min-w-0 space-y-3 border-0 p-0">
              <legend id={conditionHeadingId} className="mb-1 text-sm font-semibold text-[var(--clinical-foreground)]">
                Клиническое состояние
              </legend>
              <p id="condition-search-hint" className="text-xs text-[var(--clinical-foreground-muted)]">
                Поиск по названию или краткому описанию. Выберите состояние — справа появится таблица MEC.
              </p>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--clinical-foreground-muted)]"
                  aria-hidden
                />
                <Input
                  value={conditionQuery}
                  onChange={(e) => setConditionQuery(e.target.value)}
                  placeholder="Поиск: мигрень, ВТЭ, курение, ГВ…"
                  className="pl-9"
                  aria-labelledby={conditionHeadingId}
                  aria-describedby="condition-search-hint condition-count"
                />
              </div>
              <p id="condition-count" className="text-xs text-[var(--clinical-foreground-muted)]" aria-live="polite">
                {loadingCatalog
                  ? "Загрузка списка состояний…"
                  : `Показано состояний: ${filteredConditions.length} из ${conditions.length}`}
              </p>
              <div
                role="radiogroup"
                aria-labelledby={conditionHeadingId}
                className="max-h-[min(22rem,50vh)] space-y-1 overflow-y-auto rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-1"
              >
                {filteredConditions.length === 0 ? (
                  <p className="px-3 py-6 text-center text-sm text-[var(--clinical-foreground-muted)]">
                    Нет совпадений — измените запрос
                  </p>
                ) : (
                  filteredConditions.map((c) => {
                    const active = selected === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => void lookup(c.id)}
                        className={cn(
                          "w-full rounded-xl px-3 py-2.5 text-left transition motion-reduce:transition-none",
                          active
                            ? "bg-[var(--clinical-primary-muted)]/55 ring-2 ring-[var(--clinical-primary)]"
                            : "hover:bg-[var(--clinical-muted)]",
                          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--clinical-primary)]",
                        )}
                      >
                        <span className="block text-sm font-semibold leading-snug">{c.name}</span>
                        <span className="mt-0.5 block text-xs leading-relaxed text-[var(--clinical-foreground-muted)] line-clamp-2">
                          {c.summary}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </fieldset>

            <div
              ref={resultRegionRef}
              id={resultPanelId}
              tabIndex={-1}
              className="min-w-0 space-y-3 outline-none lg:sticky lg:top-24"
              aria-labelledby={result ? `${resultPanelId}-title` : undefined}
            >
              {loadingLookup ? (
                <StatusCard message="Строим таблицу MEC…" />
              ) : result ? (
                <MecResultCard result={result} titleId={`${resultPanelId}-title`} legendFor={legendFor} />
              ) : loadingCatalog ? (
                <StatusCard message="Загружаем реестр состояний…" />
              ) : (
                <Card className="border-dashed p-8 text-center text-sm text-[var(--clinical-foreground-muted)]">
                  Выберите состояние слева — таблица методов появится здесь
                </Card>
              )}
            </div>
          </div>

          {Object.keys(legend).length > 0 ? (
            <section aria-labelledby="mec-legend-heading">
              <Card className="p-4">
                <h2 id="mec-legend-heading" className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
                  Легенда категорий
                </h2>
                <ul className="flex flex-wrap gap-x-4 gap-y-3">
                  {Object.entries(legend)
                    .sort(([a], [b]) => Number(a) - Number(b))
                    .map(([k, label]) => (
                      <li key={k} className="flex max-w-xs items-center gap-2 text-xs leading-snug">
                        <MecCategoryBadge value={Number(k)} legendText={label} />
                        <span className="text-[var(--clinical-foreground-muted)]">{label}</span>
                      </li>
                    ))}
                </ul>
              </Card>
            </section>
          ) : null}
        </TabsContent>

        <TabsContent value="spr" className="mt-0 grid gap-4 focus-visible:outline-none lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Беременность достоверно исключена?</CardTitle>
              <CardDescription>
                Отметьте верные утверждения. Беременность считается достоверно исключённой, если верно
                хотя бы одно.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <ul className="space-y-3">
                {SPR_CRITERIA.map((c) => {
                  const checked = answers[c.id] === true;
                  return (
                    <li key={c.id}>
                      <label className="flex cursor-pointer gap-3 rounded-xl border border-transparent px-1 py-1 hover:border-[var(--clinical-border)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--clinical-primary)]">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) => setAnswers((a) => ({ ...a, [c.id]: v === true }))}
                          aria-labelledby={`spr-${c.id}`}
                        />
                        <span id={`spr-${c.id}`} className="text-sm leading-relaxed">
                          {c.text}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <Button
                type="button"
                className="w-full sm:w-auto"
                disabled={loadingPregnancy}
                aria-busy={loadingPregnancy}
                onClick={() => void runPregnancy()}
              >
                {loadingPregnancy ? <Spinner /> : null}
                Проверить
              </Button>
              {pregnancy ? (
                <ResultBanner
                  ok={pregnancy.excluded}
                  live="polite"
                  title={
                    pregnancy.excluded
                      ? "Беременность достоверно исключена"
                      : "Беременность не исключена по анамнезу"
                  }
                  detail={
                    pregnancy.excluded
                      ? `Сработали критерии: ${pregnancy.matchedCriteria.join(", ")}`
                      : "Выполните тест и/или УЗИ перед назначением контрацепции."
                  }
                />
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Пропущенные КОК</CardTitle>
              <CardDescription>Алгоритм действий по числу пропущенных таблеток в текущей упаковке.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="missed-count" className="text-xs font-semibold text-[var(--clinical-foreground-muted)]">
                    Пропущено таблеток
                  </label>
                  <Input
                    id="missed-count"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={10}
                    value={missed}
                    onChange={(e) => setMissed(Math.min(10, Math.max(0, Number(e.target.value) || 0)))}
                    className="w-24"
                  />
                </div>
                <Button type="button" disabled={loadingMissed} aria-busy={loadingMissed} onClick={() => void runMissed()}>
                  {loadingMissed ? <Spinner /> : null}
                  Рассчитать
                </Button>
              </div>
              {missedResult ? (
                <section
                  className="space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-muted)]/25 p-4"
                  aria-labelledby="missed-coc-steps"
                >
                  <h3 id="missed-coc-steps" className="sr-only">
                    Рекомендуемые действия при пропуске КОК
                  </h3>
                  <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
                    {missedResult.steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                  <div className="flex flex-wrap gap-2" role="list" aria-label="Дополнительные меры">
                    <Badge variant="secondary" role="listitem">
                      Барьерная защита:{" "}
                      {missedResult.backupDays > 0 ? `${missedResult.backupDays} дн.` : "не требуется"}
                    </Badge>
                    <Badge
                      variant={missedResult.considerEc ? "destructive" : "secondary"}
                      role="listitem"
                    >
                      Экстренная контрацепция: {missedResult.considerEc ? "рассмотреть" : "не требуется"}
                    </Badge>
                  </div>
                </section>
              ) : null}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <footer className="space-y-3">
        <p className="text-center text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
          Формулировки собственные по мотивам ВОЗ MEC 5-е изд. На 15.12.2026 у ВОЗ уже 6-е изд.
          (ноябрь 2025, ISBN 978-92-4-011558-3); категории 6-го издания сюда не переносились.
          Плюс отечественные критерии 2023 и КР МЗ РФ 2026; сверяйте с действующим полным реестром.
        </p>
        <ClinicalCdssDisclaimer />
      </footer>
    </main>
  );
}

function MecResultCard({
  result,
  titleId,
  legendFor,
}: {
  result: LookupResult;
  titleId: string;
  legendFor: (n: number) => string | undefined;
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-[var(--clinical-border)] bg-[var(--clinical-muted)]/30 pb-4">
        <CardTitle id={titleId} className="text-xl">
          {result.conditionName}
        </CardTitle>
        <CardDescription className="text-sm leading-relaxed">{result.summary}</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <ul className="divide-y border-b border-[var(--clinical-border)] md:hidden" aria-label="Методы и категории MEC">
          {result.rows.map((row) => (
            <li key={row.methodId} className="space-y-2 px-4 py-3">
              <p className="text-sm font-semibold">{row.methodName}</p>
              <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <div>
                  <dt className="font-medium text-[var(--clinical-foreground-muted)]">Начало</dt>
                  <dd className="mt-0.5">
                    <MecCategoryBadge value={row.start} legendText={legendFor(row.start)} />
                  </dd>
                </div>
                <div>
                  <dt className="font-medium text-[var(--clinical-foreground-muted)]">Продолжение</dt>
                  <dd className="mt-0.5">
                    <MecCategoryBadge value={row.cont} legendText={legendFor(row.cont)} />
                  </dd>
                </div>
              </dl>
              {row.note ? (
                <p className="text-xs text-[var(--clinical-foreground-muted)]">
                  <span className="font-medium">Примечание: </span>
                  {row.note}
                </p>
              ) : null}
            </li>
          ))}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <caption className="sr-only">
              Категории приемлемости контрацепции для состояния «{result.conditionName}»
            </caption>
            <thead>
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">
                <th scope="col" className="px-5 py-3 font-semibold">
                  Метод
                </th>
                <th scope="col" className="px-3 py-3">
                  Начало
                </th>
                <th scope="col" className="px-3 py-3">
                  Продолжение
                </th>
                <th scope="col" className="px-5 py-3">
                  Примечание
                </th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => (
                <tr
                  key={row.methodId}
                  className="border-t border-[var(--clinical-border)] even:bg-[var(--clinical-muted)]/20"
                >
                  <th scope="row" className="px-5 py-3 text-left font-medium">
                    {row.methodName}
                  </th>
                  <td className="px-3 py-3">
                    <MecCategoryBadge value={row.start} legendText={legendFor(row.start)} />
                  </td>
                  <td className="px-3 py-3">
                    <MecCategoryBadge value={row.cont} legendText={legendFor(row.cont)} />
                  </td>
                  <td className="px-5 py-3 text-[var(--clinical-foreground-muted)]">{row.note ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="border-t border-[var(--clinical-border)] bg-[var(--clinical-muted)]/25 px-5 py-3 text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
          Источник: {result.attribution.organization} — {result.attribution.document} (
          {result.attribution.year}). {result.disclaimer}
        </p>
      </CardContent>
    </Card>
  );
}

function StatusCard({ message }: { message: string }) {
  return (
    <Card className="flex items-center justify-center gap-2 p-10 text-sm text-[var(--clinical-foreground-muted)]" role="status" aria-live="polite">
      <Spinner className="h-5 w-5" />
      {message}
    </Card>
  );
}

function QuickLink({
  href,
  icon: Icon,
  title,
  subtitle,
}: {
  href: string;
  icon: ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] px-3 py-2.5 transition hover:border-[var(--clinical-primary)]/50 hover:bg-[var(--clinical-muted)] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--clinical-primary)]"
      aria-label={`${title}. ${subtitle}`}
    >
      <Icon className="h-4 w-4 shrink-0 text-[var(--clinical-primary-deep)]" aria-hidden />
      <span className="min-w-0">
        <span className="block text-sm font-semibold leading-tight">{title}</span>
        <span className="block text-[11px] text-[var(--clinical-foreground-muted)]">{subtitle}</span>
      </span>
    </Link>
  );
}

function ErrorBanner({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  return (
    <ResultBanner
      ok={false}
      live="assertive"
      title="Ошибка"
      detail={message}
      action={
        <Button type="button" variant="ghost" size="sm" onClick={onDismiss}>
          Скрыть
        </Button>
      }
    />
  );
}

function ResultBanner({
  ok,
  title,
  detail,
  action,
  live = "polite",
}: {
  ok: boolean;
  title: string;
  detail: string;
  action?: ReactNode;
  live?: "polite" | "assertive";
}) {
  const Icon = ok ? CheckCircle2 : AlertCircle;
  return (
    <div
      className={cn(
        "flex gap-3 rounded-2xl border p-4",
        ok
          ? "border-emerald-500/30 bg-emerald-500/10 dark:border-emerald-600/40 dark:bg-emerald-950/40"
          : "border-red-500/30 bg-red-500/10 dark:border-red-600/40 dark:bg-red-950/40",
      )}
      role={ok ? "status" : "alert"}
      aria-live={live}
    >
      <Icon
        className={cn(
          "mt-0.5 h-5 w-5 shrink-0",
          ok ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400",
        )}
        aria-hidden
      />
      <span className="min-w-0 flex-1 space-y-1">
        <span className="block text-sm font-bold text-[var(--clinical-foreground)]">{title}</span>
        <span className="block text-sm text-[var(--clinical-foreground-muted)]">{detail}</span>
        {action}
      </span>
    </div>
  );
}
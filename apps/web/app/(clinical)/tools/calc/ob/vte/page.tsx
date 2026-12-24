"use client";

import { useEffect, useMemo, useState } from "react";

import { calc2 } from "@/components/calculators/shared/calc2-ui";

type VteFactor = { id: string; label: string; antenatal: number; postnatal: number };
type VteResult = {
  antenatalScore: number;
  postnatalScore: number | null;
  group: "low" | "intermediate" | "high";
  groupLabel: string;
  matchedFactors: string[];
  prophylaxis: string[];
  attribution: string;
  disclaimer: string;
};

const BADGE: Record<VteResult["group"], string> = {
  low: "bg-emerald-600",
  intermediate: "bg-amber-600",
  high: "bg-rose-600",
};

const GROUP_TITLE =
  "text-sm font-semibold text-[color:color-mix(in_srgb,var(--chart-3)_42%,var(--clinical-foreground))]";

function pointsLabel(n: number) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  const word =
    mod10 === 1 && mod100 !== 11 ? "балл" : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? "балла" : "баллов";
  return `${n} ${word}`;
}

function FactorRow({
  id,
  label,
  points,
  checked,
  onToggle,
}: {
  id: string;
  label: string;
  points: number;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <label
      className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 ${
        checked
          ? "border-[var(--clinical-primary)] bg-[var(--clinical-primary-muted)]"
          : "border-[var(--clinical-border)] bg-[var(--clinical-card)]"
      }`}
    >
      <input
        className="size-5 shrink-0 accent-[var(--clinical-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--clinical-ring)]"
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        aria-describedby={`${id}-points`}
      />
      <span className="min-w-0 flex-1 text-[0.9375rem] leading-snug text-[var(--clinical-foreground)]">{label}</span>
      <span
        id={`${id}-points`}
        className="w-[5.75rem] shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums text-[var(--clinical-foreground)]"
      >
        {pointsLabel(points)}
      </span>
    </label>
  );
}

export default function VtePage() {
  const [factors, setFactors] = useState<VteFactor[]>([]);
  const [antenatal, setAntenatal] = useState<string[]>([]);
  const [postnatal, setPostnatal] = useState<string[]>([]);
  const [includePost, setIncludePost] = useState(false);
  const [r, setR] = useState<VteResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [factorsReady, setFactorsReady] = useState(false);

  useEffect(() => {
    fetch("/api/calcs2")
      .then((x) => x.json())
      .then((d) => setFactors(d.vteFactors ?? []))
      .catch(() => setFactors([]))
      .finally(() => setFactorsReady(true));
  }, []);

  const grouped = useMemo(() => {
    const ant = factors.filter((f) => f.antenatal > 0);
    const post = factors.filter((f) => f.antenatal === 0 && f.postnatal > 0);
    return { ant, post };
  }, [factors]);

  function toggle(list: string[], set: (v: string[]) => void, id: string) {
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function calc() {
    setBusy(true);
    try {
      const res = await fetch("/api/calcs2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tool: "vte",
          payload: { antenatalFactorIds: antenatal, postnatalFactorIds: postnatal, includePostnatal: includePost },
        }),
      });
      setR(await res.json());
    } finally {
      setBusy(false);
    }
  }

  const antSum = antenatal.reduce((s, id) => s + (factors.find((f) => f.id === id)?.antenatal ?? 0), 0);
  const postSum = postnatal.reduce((s, id) => s + (factors.find((f) => f.id === id)?.postnatal ?? 0), 0);

  return (
    <main className={`${calc2.main} overflow-x-hidden px-4 pb-6 sm:px-6`}>
      <h1 className="text-2xl font-semibold text-[var(--clinical-foreground)]">Риск ВТЭО: беременность / послеродовый</h1>
      <p className={calc2.lead}>
        Балльная оценка факторов → группа риска → направления профилактики. Дозы НМГ — решение врача.
        Ориентир: КР МЗ РФ и RCOG Green-top 37a. Не диагноз.
      </p>

      <fieldset className="mt-5 min-w-0">
        <legend className={GROUP_TITLE}>Антенатальные факторы (баллы: 1–4)</legend>
        {!factorsReady ? <p className={`mt-2 text-sm ${calc2.muted}`}>Загружаю факторы…</p> : null}
        {factorsReady && grouped.ant.length === 0 ? (
          <p className={`mt-2 text-sm ${calc2.warn}`}>Факторы не загрузились. Обновите страницу.</p>
        ) : null}
        <div className="mt-3 grid gap-2">
          {grouped.ant.map((f) => (
            <FactorRow
              key={f.id}
              id={f.id}
              label={f.label}
              points={f.antenatal}
              checked={antenatal.includes(f.id)}
              onToggle={() => toggle(antenatal, setAntenatal, f.id)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-5 min-w-0">
        <legend className={`flex items-center gap-2 ${GROUP_TITLE}`}>
          <input
            className="size-5 shrink-0 accent-[var(--clinical-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--clinical-ring)]"
            type="checkbox"
            checked={includePost}
            aria-label="Оценить послеродовые факторы"
            onChange={(e) => setIncludePost(e.target.checked)}
          />
          Оценить послеродовые факторы
        </legend>
        {includePost && (
          <div className="mt-3 grid gap-2">
            {grouped.post.map((f) => (
              <FactorRow
                key={f.id}
                id={`post-${f.id}`}
                label={f.label}
                points={f.postnatal}
                checked={postnatal.includes(f.id)}
                onToggle={() => toggle(postnatal, setPostnatal, f.id)}
              />
            ))}
          </div>
        )}
      </fieldset>

      <button className={`${calc2.button} min-h-11 w-full sm:w-auto`} disabled={busy} onClick={calc}>
        {busy ? "Считаю…" : `Оценить (антенатально ${pointsLabel(antSum)}${includePost ? `, послеродово ${pointsLabel(postSum)}` : ""})`}
      </button>

      {r && (
        <section className={`mt-6 ${calc2.panel}`} aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-medium text-[var(--clinical-foreground)]">
              Антенатально: {pointsLabel(r.antenatalScore)}
              {r.postnatalScore != null ? ` · послеродово: ${pointsLabel(r.postnatalScore)}` : ""}
            </h2>
            <span className={`rounded px-2 py-0.5 text-xs font-semibold text-white ${BADGE[r.group]}`}>{r.groupLabel}</span>
          </div>

          <h3 className={`mt-4 ${GROUP_TITLE}`}>Направления профилактики</h3>
          <ul className="mt-1 list-disc pl-5 text-sm text-[var(--clinical-foreground)]">
            {r.prophylaxis.map((a, i) => <li key={i}>{a}</li>)}
          </ul>

          <h3 className={`mt-4 text-sm font-semibold ${calc2.muted}`}>Учтённые факторы</h3>
          <p className={`mt-1 text-sm ${calc2.muted}`}>{r.matchedFactors.length ? r.matchedFactors.join("; ") : "не выбраны"}</p>
          <p className={`mt-2 text-xs ${calc2.muted}`}>{r.attribution}</p>
          <p className={`mt-1 text-xs ${calc2.muted}`}>{r.disclaimer}</p>
        </section>
      )}
    </main>
  );
}

"use client";

import { useState } from "react";

import { calc2 } from "@/components/calculators/shared/calc2-ui";

type PulResult = {
  ratio: number | null;
  ratioLabel: string;
  category: "likely_viable" | "likely_failing" | "ectopic_concern" | "incomplete";
  headline: string;
  actions: string[];
  flags: string[];
  missing: string[];
  attribution: string;
  disclaimer: string;
};

const BADGE: Record<PulResult["category"], { label: string; cls: string }> = {
  likely_viable: { label: "Вероятна маточная", cls: "bg-emerald-600" },
  likely_failing: { label: "Вероятен регресс", cls: "bg-amber-600" },
  ectopic_concern: { label: "Настороженность: эктопическая", cls: "bg-rose-600" },
  incomplete: { label: "Данных недостаточно", cls: "bg-slate-600" },
};

export default function PulPage() {
  const [hcg0, setHcg0] = useState("");
  const [hcg48, setHcg48] = useState("");
  const [prog, setProg] = useState("");
  const [r, setR] = useState<PulResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function calc() {
    setBusy(true);
    try {
      const res = await fetch("/api/calcs2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tool: "pul",
          payload: {
            hcg0: Number(hcg0),
            hcg48: Number(hcg48),
            progesteroneNgMl: prog ? Number(prog) : undefined,
          },
        }),
      });
      setR(await res.json());
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={calc2.main}>
      <h1 className="text-2xl font-semibold">PUL: триаж беременности по β-ХГЧ</h1>
      <p className={calc2.lead}>
        Плодное яйцо в матке не визуализируется → пара β-ХГЧ (0 и 48 ч) + прогестерон (опционально).
      </p>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="text-sm">
          β-ХГЧ 0 ч, МЕ/л
          <input className={calc2.field} inputMode="decimal" value={hcg0} onChange={(e) => setHcg0(e.target.value)} />
        </label>
        <label className="text-sm">
          β-ХГЧ 48 ч, МЕ/л
          <input className={calc2.field} inputMode="decimal" value={hcg48} onChange={(e) => setHcg48(e.target.value)} />
        </label>
        <label className="text-sm">
          Прогестерон, нг/мл
          <input className={calc2.field} inputMode="decimal" placeholder="опц." value={prog} onChange={(e) => setProg(e.target.value)} />
        </label>
      </div>

      <button className={calc2.button} disabled={busy || !hcg0 || !hcg48} onClick={calc}>
        {busy ? "Считаю…" : "Оценить динамику"}
      </button>

      {r && (
        <section className={`mt-6 ${calc2.panel}`} aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-medium">{r.headline}</h2>
            <span className={`rounded px-2 py-0.5 text-xs font-semibold text-white ${BADGE[r.category].cls}`}>
              {BADGE[r.category].label}
            </span>
          </div>
          {r.ratioLabel !== "—" && <p className={`mt-1 text-sm ${calc2.muted}`}>Динамика: {r.ratioLabel}</p>}

          <h3 className={`mt-4 text-sm ${calc2.accent}`}>Действие</h3>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {r.actions.map((a, i) => <li key={i}>{a}</li>)}
          </ul>

          {r.flags.length > 0 && (
            <>
              <h3 className={`mt-4 text-sm font-semibold ${calc2.warn}`}>Особые отметки</h3>
              <ul className={`mt-1 list-disc pl-5 text-sm ${calc2.warn}`}>
                {r.flags.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            </>
          )}

          <h3 className={`mt-4 text-sm font-semibold ${calc2.muted}`}>Обоснование</h3>
          <p className={`mt-1 text-xs ${calc2.muted}`}>{r.attribution}</p>
          <p className={`mt-2 text-xs ${calc2.muted}`}>{r.disclaimer}</p>
        </section>
      )}
    </main>
  );
}

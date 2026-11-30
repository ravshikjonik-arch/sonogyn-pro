"use client";

import { useState } from "react";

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
    <main className="mx-auto max-w-2xl p-6 text-slate-100">
      <h1 className="text-2xl font-semibold">PUL: триаж беременности по β-hCG</h1>
      <p className="mt-1 text-sm text-slate-400">
        Плодное яйцо в матке не визуализируется → пара β-hCG (0 и 48 ч) + прогестерон (опционально).
      </p>

      <div className="mt-6 grid grid-cols-3 gap-3">
        <label className="text-sm">
          β-hCG 0 ч, МЕ/л
          <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="decimal" value={hcg0} onChange={(e) => setHcg0(e.target.value)} />
        </label>
        <label className="text-sm">
          β-hCG 48 ч, МЕ/л
          <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="decimal" value={hcg48} onChange={(e) => setHcg48(e.target.value)} />
        </label>
        <label className="text-sm">
          Прогестерон, нг/мл
          <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="decimal" placeholder="опц." value={prog} onChange={(e) => setProg(e.target.value)} />
        </label>
      </div>

      <button className="mt-4 rounded bg-sky-600 px-4 py-2 font-medium disabled:opacity-50" disabled={busy || !hcg0 || !hcg48} onClick={calc}>
        {busy ? "Считаю…" : "Оценить динамику"}
      </button>

      {r && (
        <section className="mt-6 rounded-lg border border-slate-700 bg-slate-900 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-medium">{r.headline}</h2>
            <span className={`rounded px-2 py-0.5 text-xs font-semibold text-white ${BADGE[r.category].cls}`}>
              {BADGE[r.category].label}
            </span>
          </div>
          {r.ratioLabel !== "—" && <p className="mt-1 text-sm text-slate-400">Динамика: {r.ratioLabel}</p>}

          <h3 className="mt-4 text-sm font-semibold text-sky-400">Действие</h3>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {r.actions.map((a, i) => <li key={i}>{a}</li>)}
          </ul>

          {r.flags.length > 0 && (
            <>
              <h3 className="mt-4 text-sm font-semibold text-amber-400">Особые отметки</h3>
              <ul className="mt-1 list-disc pl-5 text-sm text-amber-300">
                {r.flags.map((f, i) => <li key={i}>{f}</li>)}
              </ul>
            </>
          )}

          <h3 className="mt-4 text-sm font-semibold text-slate-400">Обоснование</h3>
          <p className="mt-1 text-xs text-slate-500">{r.attribution}</p>
          <p className="mt-2 text-xs text-slate-500">{r.disclaimer}</p>
        </section>
      )}
    </main>
  );
}

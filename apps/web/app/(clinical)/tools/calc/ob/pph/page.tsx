"use client";

import { useEffect, useState } from "react";

type PphResult = {
  thresholdMl: number;
  severity: "not_pph" | "pph" | "severe" | "massive";
  severityLabel: string;
  massiveProtocol: boolean;
  shockIndex: number | null;
  siFlag: boolean;
  riskBand: string;
  riskFactors: string[];
  steps: string[];
  attribution: string;
  disclaimer: string;
};

const BADGE: Record<PphResult["severity"], string> = {
  not_pph: "bg-emerald-600",
  pph: "bg-amber-600",
  severe: "bg-orange-600",
  massive: "bg-rose-600",
};

export default function PphPage() {
  const [labels, setLabels] = useState<Array<{ id: string; label: string }>>([]);
  const [mode, setMode] = useState<"vaginal" | "cesarean">("vaginal");
  const [ebl, setEbl] = useState("");
  const [rf, setRf] = useState<string[]>([]);
  const [hr, setHr] = useState("");
  const [sbp, setSbp] = useState("");
  const [r, setR] = useState<PphResult | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/calcs2")
      .then((x) => x.json())
      .then((d) => setLabels(d.pphRiskLabels ?? []))
      .catch(() => setLabels([]));
  }, []);

  async function calc() {
    setBusy(true);
    try {
      const riskFactors: Record<string, boolean> = {};
      for (const id of rf) riskFactors[id] = true;
      const res = await fetch("/api/calcs2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tool: "pph",
          payload: {
            mode,
            eblMl: Number(ebl),
            riskFactors,
            hr: hr ? Number(hr) : undefined,
            sbp: sbp ? Number(sbp) : undefined,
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
      <h1 className="text-2xl font-semibold">ПРК: кровопотеря и протокол</h1>
      <p className="mt-1 text-sm text-slate-400">
        Порог ПРК: &gt;500 мл (влагалищные) / &gt;1000 мл (кесарево) в течение 24 ч; ≥1500 мл — протокол массивного кровотечения.
      </p>

      <div className="mt-6 grid grid-cols-4 gap-3">
        <label className="text-sm">
          Роды
          <select className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" value={mode} onChange={(e) => setMode(e.target.value as never)}>
            <option value="vaginal">Влагалищные</option>
            <option value="cesarean">Кесарево</option>
          </select>
        </label>
        <label className="text-sm">
          Кровопотеря, мл
          <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="numeric" value={ebl} onChange={(e) => setEbl(e.target.value)} />
        </label>
        <label className="text-sm">
          ЧСС, уд/мин
          <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="numeric" placeholder="опц." value={hr} onChange={(e) => setHr(e.target.value)} />
        </label>
        <label className="text-sm">
          САД, мм рт. ст.
          <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="numeric" placeholder="опц." value={sbp} onChange={(e) => setSbp(e.target.value)} />
        </label>
      </div>

      <fieldset className="mt-5">
        <legend className="text-sm font-semibold text-sky-400">Факторы риска</legend>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {labels.map((f) => (
            <label key={f.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={rf.includes(f.id)}
                onChange={() => setRf(rf.includes(f.id) ? rf.filter((x) => x !== f.id) : [...rf, f.id])}
              />
              <span>{f.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <button className="mt-4 rounded bg-sky-600 px-4 py-2 font-medium disabled:opacity-50" disabled={busy || !ebl} onClick={calc}>
        {busy ? "Считаю…" : "Оценить"}
      </button>

      {r && (
        <section className="mt-6 rounded-lg border border-slate-700 bg-slate-900 p-4">
          {r.massiveProtocol && (
            <div className="mb-3 rounded border border-rose-600 bg-rose-950 px-3 py-2 text-sm font-semibold text-rose-300">
              Кровопотеря ≥1500 мл — активировать протокол массивного кровотечения
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-medium">{r.severityLabel}</h2>
            <span className={`rounded px-2 py-0.5 text-xs font-semibold text-white ${BADGE[r.severity]}`}>
              {r.severity === "not_pph" ? "нет ПРК" : r.severity === "pph" ? "ПРК" : r.severity === "severe" ? "тяжёлое" : "массивное"}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Риск по факторам: {r.riskBand}
            {r.shockIndex != null && ` · шоковый индекс ${r.shockIndex}${r.siFlag ? " (≥0.9 — флаг!)" : ""}`}
          </p>

          <h3 className="mt-4 text-sm font-semibold text-sky-400">Действие</h3>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {r.steps.map((s, i) => <li key={i}>{s}</li>)}
          </ul>

          <p className="mt-3 text-xs text-slate-500">{r.attribution}</p>
          <p className="mt-1 text-xs text-slate-500">{r.disclaimer}</p>
        </section>
      )}
    </main>
  );
}

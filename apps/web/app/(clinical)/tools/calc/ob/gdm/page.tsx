"use client";

import { useState } from "react";

type GdmRow = { name: string; value: number | null; threshold: string; verdict: string };
type GdmResult = {
  verdict: "gdm" | "overt_dm" | "normal" | "incomplete";
  verdictLabel: string;
  rows: GdmRow[];
  tactics: string[];
  missing: string[];
  attribution: string;
  disclaimer: string;
};

const BADGE: Record<GdmResult["verdict"], string> = {
  gdm: "bg-amber-600",
  overt_dm: "bg-rose-600",
  normal: "bg-emerald-600",
  incomplete: "bg-slate-600",
};

export default function GdmPage() {
  const [fasting, setFasting] = useState("");
  const [h1, setH1] = useState("");
  const [h2, setH2] = useState("");
  const [week, setWeek] = useState("");
  const [r, setR] = useState<GdmResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function calc() {
    setBusy(true);
    try {
      const res = await fetch("/api/calcs2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tool: "gdm",
          payload: {
            fasting: fasting ? Number(fasting) : undefined,
            h1: h1 ? Number(h1) : undefined,
            h2: h2 ? Number(h2) : undefined,
            gestWeek: week ? Number(week) : undefined,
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
      <h1 className="text-2xl font-semibold">ГСД: ОГТТ 75 г</h1>
      <p className="mt-1 text-sm text-slate-400">
        Критерии IADPSG / КР МЗ РФ: натощак ≥5.1, 1 ч ≥10.0, 2 ч ≥8.5 ммоль/л (достаточно одного). Натощак ≥7.0 — впервые выявленный СД.
      </p>

      <div className="mt-6 grid grid-cols-4 gap-3">
        <label className="text-sm">
          Натощак
          <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="decimal" value={fasting} onChange={(e) => setFasting(e.target.value)} />
        </label>
        <label className="text-sm">
          Через 1 ч
          <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="decimal" placeholder="опц." value={h1} onChange={(e) => setH1(e.target.value)} />
        </label>
        <label className="text-sm">
          Через 2 ч
          <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="decimal" value={h2} onChange={(e) => setH2(e.target.value)} />
        </label>
        <label className="text-sm">
          Срок, нед
          <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="numeric" placeholder="опц." value={week} onChange={(e) => setWeek(e.target.value)} />
        </label>
      </div>

      <button className="mt-4 rounded bg-sky-600 px-4 py-2 font-medium disabled:opacity-50" disabled={busy} onClick={calc}>
        {busy ? "Считаю…" : "Интерпретировать"}
      </button>

      {r && (
        <section className="mt-6 rounded-lg border border-slate-700 bg-slate-900 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-medium">{r.verdictLabel}</h2>
            <span className={`rounded px-2 py-0.5 text-xs font-semibold text-white ${BADGE[r.verdict]}`}>
              {r.verdict === "gdm" ? "ГСД" : r.verdict === "overt_dm" ? "СД" : r.verdict === "normal" ? "Норма" : "Недостаточно"}
            </span>
          </div>

          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-slate-500">
                <th className="py-1">Точка</th>
                <th>Значение</th>
                <th>Порог</th>
                <th>Вердикт</th>
              </tr>
            </thead>
            <tbody>
              {r.rows.map((row, i) => (
                <tr key={i} className="border-t border-slate-800">
                  <td className="py-1">{row.name}</td>
                  <td>{row.value ?? "—"}</td>
                  <td className="text-slate-500">{row.threshold}</td>
                  <td className={row.verdict === "норма" ? "text-emerald-400" : row.verdict === "—" ? "text-slate-500" : "text-amber-400"}>{row.verdict}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className="mt-4 text-sm font-semibold text-sky-400">Действие</h3>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {r.tactics.map((t, i) => <li key={i}>{t}</li>)}
          </ul>
          {r.missing.length > 0 && <p className="mt-2 text-sm text-amber-300">Не хватает: {r.missing.join(", ")}.</p>}

          <p className="mt-3 text-xs text-slate-500">{r.attribution}</p>
          <p className="mt-1 text-xs text-slate-500">{r.disclaimer}</p>
        </section>
      )}
    </main>
  );
}

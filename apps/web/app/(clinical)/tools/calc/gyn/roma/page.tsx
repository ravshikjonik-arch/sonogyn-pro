"use client";

import { useState } from "react";

type RomaResult = {
  pi: number;
  romaPercent: number;
  cutoffPercent: number;
  band: string;
  note: string;
  attribution: string;
  disclaimer: string;
};

export default function RomaPage() {
  const [ca, setCa] = useState("");
  const [he4, setHe4] = useState("");
  const [pre, setPre] = useState<"pre" | "post">("pre");
  const [r, setR] = useState<RomaResult | null>(null);
  const [busy, setBusy] = useState(false);

  async function calc() {
    setBusy(true);
    try {
      const res = await fetch("/api/calcs2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tool: "roma",
          payload: { ca125Uml: Number(ca), he4PmolL: Number(he4), premenopausal: pre === "pre" },
        }),
      });
      setR(await res.json());
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-6 text-slate-100">
      <h1 className="text-2xl font-semibold">ROMA (HE4 + CA125)</h1>
      <p className="mt-1 text-sm text-slate-400">
        Лабораторная вторая линия при образовании придатков; при установленном образовании первична УЗ-модель (ADNEX/O-RADS).
      </p>

      <div className="mt-6 grid grid-cols-3 gap-3">
        <label className="text-sm">
          CA125, Ед/мл
          <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="decimal" value={ca} onChange={(e) => setCa(e.target.value)} />
        </label>
        <label className="text-sm">
          HE4, пмоль/л
          <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="decimal" value={he4} onChange={(e) => setHe4(e.target.value)} />
        </label>
        <label className="text-sm">
          Менопауза
          <select className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" value={pre} onChange={(e) => setPre(e.target.value as never)}>
            <option value="pre">Пременопауза</option>
            <option value="post">Постменопауза</option>
          </select>
        </label>
      </div>

      <button className="mt-4 rounded bg-sky-600 px-4 py-2 font-medium disabled:opacity-50" disabled={busy || !ca || !he4} onClick={calc}>
        {busy ? "Считаю…" : "Рассчитать ROMA"}
      </button>

      {r && (
        <section className="mt-6 rounded-lg border border-slate-700 bg-slate-900 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-sky-400">{r.romaPercent}%</span>
              <span className="text-sm text-slate-400">PI = {r.pi} · порог {r.cutoffPercent}%</span>
            </div>
            <span className={`rounded px-2 py-0.5 text-xs font-semibold text-white ${r.band === "высокий риск" ? "bg-rose-600" : "bg-emerald-600"}`}>
              {r.band}
            </span>
          </div>
          <p className="mt-3 text-sm text-slate-400">{r.note}</p>
          <p className="mt-3 text-xs text-slate-500">{r.attribution}</p>
          <p className="mt-1 text-xs text-slate-500">{r.disclaimer}</p>
        </section>
      )}
    </main>
  );
}

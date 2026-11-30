"use client";

import { useEffect, useMemo, useState } from "react";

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

export default function VtePage() {
  const [factors, setFactors] = useState<VteFactor[]>([]);
  const [antenatal, setAntenatal] = useState<string[]>([]);
  const [postnatal, setPostnatal] = useState<string[]>([]);
  const [includePost, setIncludePost] = useState(false);
  const [r, setR] = useState<VteResult | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/calcs2")
      .then((x) => x.json())
      .then((d) => setFactors(d.vteFactors ?? []))
      .catch(() => setFactors([]));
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
    <main className="mx-auto max-w-2xl p-6 text-slate-100">
      <h1 className="text-2xl font-semibold">Риск ВТЭО: беременность / послеродовый</h1>
      <p className="mt-1 text-sm text-slate-400">Балльная оценка факторов → группа риска → направления профилактики. Дозы НМГ — решение врача.</p>

      <fieldset className="mt-6">
        <legend className="text-sm font-semibold text-sky-400">Антенатальные факторы (баллы: 1–4)</legend>
        <div className="mt-2 grid gap-1.5">
          {grouped.ant.map((f) => (
            <label key={f.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={antenatal.includes(f.id)} onChange={() => toggle(antenatal, setAntenatal, f.id)} />
              <span>{f.label}</span>
              <span className="ml-auto text-xs text-slate-500">{f.antenatal} б.</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-5">
        <legend className="flex items-center gap-2 text-sm font-semibold text-sky-400">
          <input type="checkbox" checked={includePost} onChange={(e) => setIncludePost(e.target.checked)} />
          Оценить послеродовые факторы
        </legend>
        {includePost && (
          <div className="mt-2 grid gap-1.5">
            {grouped.post.map((f) => (
              <label key={f.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={postnatal.includes(f.id)} onChange={() => toggle(postnatal, setPostnatal, f.id)} />
                <span>{f.label}</span>
                <span className="ml-auto text-xs text-slate-500">{f.postnatal} б.</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <button className="mt-4 rounded bg-sky-600 px-4 py-2 font-medium" disabled={busy} onClick={calc}>
        {busy ? "Считаю…" : `Оценить (антенатально ${antSum}${includePost ? `, послеродово ${postSum}` : ""} б.)`}
      </button>

      {r && (
        <section className="mt-6 rounded-lg border border-slate-700 bg-slate-900 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-medium">
              Антенатально: {r.antenatalScore} б.
              {r.postnatalScore != null ? ` · послеродово: ${r.postnatalScore} б.` : ""}
            </h2>
            <span className={`rounded px-2 py-0.5 text-xs font-semibold text-white ${BADGE[r.group]}`}>{r.groupLabel}</span>
          </div>

          <h3 className="mt-4 text-sm font-semibold text-sky-400">Направления профилактики</h3>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {r.prophylaxis.map((a, i) => <li key={i}>{a}</li>)}
          </ul>

          <h3 className="mt-4 text-sm font-semibold text-slate-400">Учтённые факторы</h3>
          <p className="mt-1 text-xs text-slate-500">{r.matchedFactors.length ? r.matchedFactors.join("; ") : "не выбраны"}</p>
          <p className="mt-2 text-xs text-slate-500">{r.attribution}</p>
          <p className="mt-1 text-xs text-slate-500">{r.disclaimer}</p>
        </section>
      )}
    </main>
  );
}

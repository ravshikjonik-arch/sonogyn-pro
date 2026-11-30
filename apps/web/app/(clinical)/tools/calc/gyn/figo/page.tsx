"use client";

import { useState } from "react";

type FigoResult = {
  stage: string;
  descriptor: string;
  notes: string[];
  attribution: string;
  disclaimer: string;
};

type Kind = "cervix" | "endometrium" | "ovary";

const TABS: Array<{ id: Kind; label: string }> = [
  { id: "cervix", label: "Шейка 2018" },
  { id: "endometrium", label: "Эндометрий 2023" },
  { id: "ovary", label: "Яичники 2014" },
];

const BOOLS: Record<Kind, Array<{ key: string; label: string }>> = {
  cervix: [
    { key: "upperVagina", label: "Верхняя треть влагалища" },
    { key: "lowerVagina", label: "Нижняя треть влагалища" },
    { key: "parametrial", label: "Параметрий" },
    { key: "pelvicWall", label: "Стенка таза" },
    { key: "hydronephrosis", label: "Гидронефроз/нефункционирующая почка" },
    { key: "bladderRectalMucosa", label: "Слизистая мочевого пузыря/прямой кишки" },
    { key: "distant", label: "Отдалённые метастазы" },
  ],
  endometrium: [
    { key: "cervixGlands", label: "Железы шейки матки" },
    { key: "cervixStroma", label: "Строма шейки матки" },
    { key: "serosaOrAdnexa", label: "Сероза и/или придатки" },
    { key: "vaginaOrParametrium", label: "Влагалище и/или параметрий" },
    { key: "paraAortic", label: "Парааортальные узлы" },
    { key: "bladderRectalMucosa", label: "Слизистая мочевого пузыря/прямой кишки" },
    { key: "peritonealBeyondPelvis", label: "Брюшина за пределами малого таза" },
    { key: "distant", label: "Отдалённые метастазы" },
  ],
  ovary: [
    { key: "capsuleIntact", label: "Капсула интактна" },
    { key: "surface", label: "Опухоль на поверхности яичника" },
    { key: "positiveCytology", label: "Позитивная цитология (смывы/асцит)" },
    { key: "pleuralEffusionPositive", label: "Плевральный выпот с позитивной цитологией" },
    { key: "distantParenchymal", label: "Отдалённые/паренхиматозные метастазы" },
  ],
};

const SELECTS: Record<Kind, Array<{ key: string; label: string; options: Array<[string, string]> }>> = {
  cervix: [{ key: "nodes", label: "Лимфоузлы", options: [["none", "нет"], ["pelvic", "тазовые"], ["paraAortic", "парааортальные"]] }],
  endometrium: [
    { key: "pelvicNodes", label: "Тазовые узлы", options: [["none", "нет"], ["micro", "микрометастазы"], ["macro", "макрометастазы"]] },
    {
      key: "molecular",
      label: "Молекулярный класс (если известен)",
      options: [["", "не известен"], ["POLEmut", "POLEmut"], ["MMRd", "MMRd"], ["p53abn", "p53abn"], ["NSMP", "NSMP"]],
    },
  ],
  ovary: [
    { key: "laterality", label: "Сторона", options: [["one", "один яичник"], ["both", "оба яичника"]] },
    { key: "rupture", label: "Разрыв", options: [["none", "нет"], ["surgical", "интраоперационный"], ["preoperative", "до операции"]] },
    { key: "pelvisImplants", label: "Импланты в тазу", options: [["none", "нет"], ["micro", "микроскопические"], ["macro", "макроскопические"]] },
    { key: "nodes", label: "Ретроперитонеальные узлы", options: [["none", "нет"], ["le10mm", "≤10 мм"], ["gt10mm", ">10 мм"]] },
    {
      key: "peritonealBeyondPelvis",
      label: "Отсевы за пределами таза",
      options: [["none", "нет"], ["micro", "микроскопические"], ["le2mm", "≤2 мм"], ["gt2mm", ">2 мм"]],
    },
  ],
};

export default function FigoPage() {
  const [kind, setKind] = useState<Kind>("cervix");
  const [bools, setBools] = useState<Record<string, boolean>>({});
  const [sel, setSel] = useState<Record<string, string>>({});
  const [num, setNum] = useState<Record<string, string>>({});
  const [tool, setTool] = useState("figoCervix");
  const [r, setR] = useState<FigoResult | null>(null);
  const [busy, setBusy] = useState(false);

  function switchKind(k: Kind) {
    setKind(k);
    setTool(k === "cervix" ? "figoCervix" : k === "endometrium" ? "figoEndometrium" : "figoOvary");
    setBools({});
    setSel({});
    setNum({});
    setR(null);
  }

  async function calc() {
    setBusy(true);
    try {
      const payload: Record<string, unknown> = {
        ...Object.fromEntries(Object.entries(bools)),
        ...Object.fromEntries(Object.entries(sel).map(([k, v]) => [k, v === "" ? undefined : v])),
        ...Object.fromEntries(Object.entries(num).map(([k, v]) => [k, v === "" ? undefined : Number(v)])),
      };
      if (kind === "endometrium" && !payload.myometrialInvasion) payload.myometrialInvasion = "none";
      if (kind === "ovary" && !payload.rupture) payload.rupture = "none";
      const res = await fetch("/api/calcs2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool, payload }),
      });
      setR(await res.json());
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl p-6 text-slate-100">
      <h1 className="text-2xl font-semibold">FIGO-стадирование</h1>
      <div className="mt-3 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`rounded px-3 py-1.5 text-sm ${kind === t.id ? "bg-sky-600 font-medium" : "bg-slate-800 text-slate-300"}`}
            onClick={() => switchKind(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {kind === "cervix" && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="text-sm">Инвазия стромы, мм (IA)
            <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="decimal" value={num.invasionMm ?? ""} onChange={(e) => setNum({ ...num, invasionMm: e.target.value })} />
          </label>
          <label className="text-sm">Наибольший размер, мм
            <input className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" inputMode="decimal" value={num.tumorSizeMm ?? ""} onChange={(e) => setNum({ ...num, tumorSizeMm: e.target.value })} />
          </label>
        </div>
      )}
      {kind === "endometrium" && (
        <label className="mt-4 block text-sm">Инвазия миометрия
          <select className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" value={sel.myometrialInvasion ?? "none"} onChange={(e) => setSel({ ...sel, myometrialInvasion: e.target.value })}>
            <option value="none">нет</option>
            <option value="lt50">&lt;50%</option>
            <option value="ge50">≥50%</option>
          </select>
        </label>
      )}

      <fieldset className="mt-4">
        <div className="grid grid-cols-2 gap-1.5">
          {BOOLS[kind].map((b) => (
            <label key={b.key} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={Boolean(bools[b.key])} onChange={(e) => setBools({ ...bools, [b.key]: e.target.checked })} />
              <span>{b.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 grid gap-3">
        {SELECTS[kind].map((s) => (
          <label key={s.key} className="text-sm">
            {s.label}
            <select className="mt-1 w-full rounded bg-slate-800 px-2 py-1.5" value={sel[s.key] ?? ""} onChange={(e) => setSel({ ...sel, [s.key]: e.target.value })}>
              {s.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        ))}
      </div>

      <button className="mt-4 rounded bg-sky-600 px-4 py-2 font-medium disabled:opacity-50" disabled={busy} onClick={calc}>
        {busy ? "…" : "Определить стадию"}
      </button>

      {r && (
        <section className="mt-6 rounded-lg border border-slate-700 bg-slate-900 p-4">
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-bold text-sky-400">{r.stage}</span>
            <span className="text-sm text-slate-300">{r.descriptor}</span>
          </div>
          {r.notes.length > 0 && (
            <ul className="mt-3 list-disc pl-5 text-sm text-amber-300">
              {r.notes.map((n, i) => <li key={i}>{n}</li>)}
            </ul>
          )}
          <p className="mt-3 text-xs text-slate-500">{r.attribution}</p>
          <p className="mt-1 text-xs text-slate-500">{r.disclaimer}</p>
        </section>
      )}
    </main>
  );
}

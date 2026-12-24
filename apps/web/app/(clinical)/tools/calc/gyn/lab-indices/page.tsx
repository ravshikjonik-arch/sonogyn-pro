"use client";

import { useState } from "react";

import { calc2 } from "@/components/calculators/shared/calc2-ui";

type Hom = { value: number; band: string; note: string; disclaimer: string };
type Cg = { clCrMlMin: number; band: string; note: string; disclaimer: string };
type Ep = { eGfrMlMin173: number; stage: string; note: string; disclaimer: string };

type Result = (Hom | Cg | Ep) & { attribution?: string };

function isHom(x: Result): x is Hom & { attribution?: string } {
  return "value" in x;
}
function isCg(x: Result): x is Cg & { attribution?: string } {
  return "clCrMlMin" in x;
}
function isEp(x: Result): x is Ep & { attribution?: string } {
  return "eGfrMlMin173" in x;
}

export default function LabIndicesPage() {
  const [ins, setIns] = useState("");
  const [glu, setGlu] = useState("");
  const [t, setT] = useState("");
  const [shbg, setShbg] = useState("");
  const [age, setAge] = useState("");
  const [w, setW] = useState("");
  const [scr, setScr] = useState("");
  const [scrUnit, setScrUnit] = useState<"umol" | "mgdl">("umol");
  const [female, setFemale] = useState(false);
  const [r, setR] = useState<Record<string, Result>>({});
  const [busy, setBusy] = useState(false);

  async function run(tool: string, payload: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch("/api/calcs2", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool, payload }),
      });
      const data = (await res.json()) as Result;
      setR((prev) => ({ ...prev, [tool]: data }));
    } finally {
      setBusy(false);
    }
  }

  const disclaimer = r.homa?.disclaimer ?? "Справочная поддержка для врачей. Не является диагнозом — решение за врачом.";

  return (
    <main className={calc2.main}>
      <h1 className="text-2xl font-semibold">Лабораторные индексы</h1>
      <p className={calc2.lead}>HOMA-IR · FAI · клиренс креатинина (Cockcroft-Gault) · СКФ (CKD-EPI 2021)</p>

      <div className="mt-6 grid gap-4">
        <section className={calc2.panel}>
          <h2 className="font-medium">HOMA-IR</h2>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <label className="text-sm">
              Инсулин, мкЕд/мл
              <input className={calc2.field} inputMode="decimal" value={ins} onChange={(e) => setIns(e.target.value)} />
            </label>
            <label className="text-sm">
              Глюкоза, ммоль/л
              <input className={calc2.field} inputMode="decimal" value={glu} onChange={(e) => setGlu(e.target.value)} />
            </label>
          </div>
          <button className={calc2.buttonSm} disabled={busy || !ins || !glu} onClick={() => run("homa", { insulinUiuMl: Number(ins), glucoseMmolL: Number(glu) })}>
            Считать
          </button>
          {r.homa && isHom(r.homa) && (
            <p className="mt-2 text-sm" aria-live="polite">
              <b className={calc2.value}>{r.homa.value}</b> — {r.homa.band}
            </p>
          )}
        </section>

        <section className={calc2.panel}>
          <h2 className="font-medium">FAI</h2>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <label className="text-sm">
              Тестостерон, нмоль/л
              <input className={calc2.field} inputMode="decimal" value={t} onChange={(e) => setT(e.target.value)} />
            </label>
            <label className="text-sm">
              ССГ, нмоль/л
              <input className={calc2.field} inputMode="decimal" value={shbg} onChange={(e) => setShbg(e.target.value)} />
            </label>
          </div>
          <button className={calc2.buttonSm} disabled={busy || !t || !shbg} onClick={() => run("fai", { testosteroneNmolL: Number(t), shbgNmolL: Number(shbg) })}>
            Считать
          </button>
          {r.fai && isHom(r.fai) && (
            <p className="mt-2 text-sm" aria-live="polite">
              <b className={calc2.value}>{r.fai.value}</b> — {r.fai.band}
            </p>
          )}
        </section>

        <section className={calc2.panel}>
          <h2 className="font-medium">Клиренс креатинина (Cockcroft-Gault)</h2>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <label className="text-sm">
              Возраст, лет
              <input className={calc2.field} inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} />
            </label>
            <label className="text-sm">
              Масса, кг
              <input className={calc2.field} inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} />
            </label>
            <label className="text-sm">
              Креатинин
              <input className={calc2.field} inputMode="decimal" value={scr} onChange={(e) => setScr(e.target.value)} />
            </label>
            <label className="text-sm">
              Единицы
              <select className={calc2.field} value={scrUnit} onChange={(e) => setScrUnit(e.target.value as never)}>
                <option value="umol">мкмоль/л</option>
                <option value="mgdl">мг/дл</option>
              </select>
            </label>
          </div>
          <label className="mt-2 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={female} onChange={(e) => setFemale(e.target.checked)} /> Женщина (×0.85)
          </label>
          <button
            className={calc2.buttonSm}
            disabled={busy || !age || !w || !scr}
            onClick={() =>
              run("cockroftGault", {
                age: Number(age),
                weightKg: Number(w),
                female,
                ...(scrUnit === "umol" ? { scrUmolL: Number(scr) } : { scrMgDl: Number(scr) }),
              })
            }
          >
            Считать
          </button>
          {r.cockroftGault && isCg(r.cockroftGault) && (
            <p className="mt-2 text-sm" aria-live="polite">
              <b className={calc2.value}>{r.cockroftGault.clCrMlMin} мл/мин</b> — {r.cockroftGault.band}
            </p>
          )}
        </section>

        <section className={calc2.panel}>
          <h2 className="font-medium">СКФ (CKD-EPI 2021)</h2>
          <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="text-sm">
              Возраст, лет
              <input className={calc2.field} inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value)} />
            </label>
            <label className="text-sm">
              Креатинин
              <input className={calc2.field} inputMode="decimal" value={scr} onChange={(e) => setScr(e.target.value)} />
            </label>
            <label className="text-sm">
              Единицы
              <select className={calc2.field} value={scrUnit} onChange={(e) => setScrUnit(e.target.value as never)}>
                <option value="umol">мкмоль/л</option>
                <option value="mgdl">мг/дл</option>
              </select>
            </label>
          </div>
          <p className={`mt-2 text-xs ${calc2.muted}`}>Пол берётся из отметки «Женщина» выше.</p>
          <button
            className={calc2.buttonSm}
            disabled={busy || !age || !scr}
            onClick={() =>
              run("ckdepi", {
                age: Number(age),
                female,
                ...(scrUnit === "umol" ? { scrUmolL: Number(scr) } : { scrMgDl: Number(scr) }),
              })
            }
          >
            Считать
          </button>
          {r.ckdepi && isEp(r.ckdepi) && (
            <p className="mt-2 text-sm" aria-live="polite">
              <b className={calc2.value}>{r.ckdepi.eGfrMlMin173} мл/мин/1.73 м²</b> — стадия {r.ckdepi.stage}
            </p>
          )}
        </section>
      </div>

      <p className={`mt-4 text-xs ${calc2.muted}`}>{disclaimer}</p>
    </main>
  );
}

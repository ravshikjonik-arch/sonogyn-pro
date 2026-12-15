"use client";

import { useMemo, useState } from "react";

import { assessCrlDating, describeCrlDating } from "@repo/medical-calculations";
import Link from "next/link";

import { CrlDatingModelPicker } from "@/components/calculators/ob/CrlDatingModelPicker";
import { useCrlDatingModel } from "@/lib/clinical/useCrlDatingModel";

export function LandingCrlWidget() {
  const [raw, setRaw] = useState("45");
  const [model, setModel] = useCrlDatingModel();
  const crl = Number(raw.replace(",", "."));
  const lines = useMemo(() => {
    const assessed = assessCrlDating(crl);
    return assessed ? describeCrlDating(assessed, model) : [];
  }, [crl, model]);

  return (
    <form
      className="rounded-3xl border border-white/15 bg-black/55 p-5 text-white shadow-xl backdrop-blur-md"
      onSubmit={(event) => event.preventDefault()}
    >
      <p className="text-[10px] font-black uppercase tracking-[0.18em] text-violet-200/80">На приёме</p>
      <h2 className="mt-2 text-xl font-black tracking-tight">Срок по КТР</h2>
      <label className="mt-4 block text-xs font-semibold text-violet-100/80" htmlFor="landing-crl-mm">
        КТР, мм
      </label>
      <input
        id="landing-crl-mm"
        inputMode="decimal"
        value={raw}
        onChange={(event) => setRaw(event.target.value)}
        className="mt-2 w-full rounded-xl border border-white/20 bg-white px-3 py-2 text-base text-slate-950 outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
      />
      <CrlDatingModelPicker model={model} onChange={setModel} className="mt-3 text-white" />
      <div role="status" className="mt-3 space-y-1 text-sm leading-relaxed text-violet-50">
        {lines.length === 0
          ? "Введите КТР в миллиметрах. INTERGROWTH-21st: 15–95 мм."
          : lines.map((line) => <p key={line}>{line}</p>)}
      </div>
      <Link
        href="/tools/calc/ob"
        className="mt-4 inline-flex rounded-xl bg-white px-4 py-2 text-sm font-semibold text-violet-950 outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
      >
        Открыть акушерский калькулятор
      </Link>
    </form>
  );
}

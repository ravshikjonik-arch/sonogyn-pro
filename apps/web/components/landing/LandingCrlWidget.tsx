"use client";

import { useMemo, useState } from "react";

import { gaDaysFromCrlTable } from "@repo/medical-calculations";
import Link from "next/link";

function formatGa(days: number): string {
  const weeks = Math.floor(days / 7);
  const rest = days % 7;
  return rest === 0 ? `${weeks} нед` : `${weeks} нед ${rest} дн`;
}

export function LandingCrlWidget() {
  const [raw, setRaw] = useState("45");
  const crl = Number(raw.replace(",", "."));
  const days = useMemo(() => (Number.isFinite(crl) ? gaDaysFromCrlTable(crl) : null), [crl]);
  const phrase =
    days === null
      ? ""
      : `КТР ${crl} мм соответствует сроку около ${formatGa(days)}. Справочно, не диагноз. Интерпретация — лечащий специалист.`;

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
      <p role="status" className="mt-3 text-sm leading-relaxed text-violet-50">
        {days === null
          ? "Введите КТР от 2 до 84 мм."
          : `Срок около ${formatGa(days)}. Таблица Медведева, на краях диапазона — Robinson.`}
      </p>
      {phrase ? (
        <p className="mt-2 text-xs leading-relaxed text-violet-100/70">{phrase}</p>
      ) : null}
      <Link
        href="/tools/calc/ob"
        className="mt-4 inline-flex rounded-xl bg-white px-4 py-2 text-sm font-semibold text-violet-950 outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
      >
        Открыть акушерский калькулятор
      </Link>
    </form>
  );
}

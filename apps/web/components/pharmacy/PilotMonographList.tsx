"use client";

import {
  PILOT_DISCLAIMER,
  isAnaferonMonograph,
  searchPilotMonographs,
  type PilotMonograph,
} from "@/lib/pharmacy/pilot-monographs";

import { pharmacyControlClass } from "./PharmacyChrome";

const FIELDS: Array<{ label: string; key: keyof PilotMonograph }> = [
  { label: "МНН в таблице", key: "innAsWritten" },
  { label: "код АТХ в таблице", key: "atcAsWritten" },
  { label: "форма", key: "dosageForm" },
  { label: "доза", key: "dosage" },
  { label: "производитель в таблице", key: "manufacturerAsWritten" },
  { label: "Rx/OTC", key: "rxOtc" },
  { label: "показания", key: "indications" },
  { label: "способ применения и дозы", key: "dosageAndAdministration" },
  { label: "противопоказания", key: "contraindications" },
  { label: "побочные действия", key: "sideEffects" },
  { label: "взаимодействия", key: "interactions" },
  { label: "хранение", key: "storage" },
];

export function PilotMonographList({ query }: { query: string }) {
  const rows = searchPilotMonographs(query);
  if (rows.length === 0) return null;
  return (
    <section aria-label="Пилотная таблица" className="min-w-0 max-w-full space-y-3" data-e2e-pilot-monographs>
      <h2 className="text-lg font-black">Пилотная таблица</h2>
      <p className="max-w-[390px] text-sm leading-relaxed [overflow-wrap:anywhere]">{PILOT_DISCLAIMER}</p>
      <div className="flex min-w-0 max-w-full flex-col gap-3">
        {rows.map((row) => (
          <PilotMonographCard key={row.tradeName} row={row} />
        ))}
      </div>
    </section>
  );
}

function PilotMonographCard({ row }: { row: PilotMonograph }) {
  const anaferon = isAnaferonMonograph(row);
  return (
    <article
      className="w-full min-w-0 max-w-[390px] break-words rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4 [overflow-wrap:anywhere]"
      data-pilot-trade={row.tradeName}
    >
      <h3 className="text-xl font-black [overflow-wrap:anywhere]">{row.tradeName}</h3>
      {row.reviewNote ? (
        <p
          role="alert"
          className={`mt-3 border-[var(--clinical-primary)] bg-[var(--clinical-muted)] p-3 text-sm leading-relaxed [overflow-wrap:anywhere] ${
            anaferon ? "border-2 text-base font-bold" : "border font-semibold"
          }`}
        >
          <span className="mb-1 block text-xs font-black uppercase tracking-wide">Предупреждение</span>
          {row.reviewNote}
        </p>
      ) : null}
      <dl className="mt-3 space-y-3 text-sm">
        {FIELDS.map((field) => {
          const value = row[field.key];
          if (typeof value !== "string") return null;
          return (
            <div key={field.key}>
              <dt className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-foreground-muted)]">{field.label}</dt>
              <dd className="mt-1 [overflow-wrap:anywhere]">
                {value}
                {anaferon && field.key === "innAsWritten" ? (
                  <span className="mt-1 block font-semibold">Не подтверждённое вещество. Смотрите предупреждение выше.</span>
                ) : null}
              </dd>
            </div>
          );
        })}
      </dl>
      <div className="mt-4 flex flex-col items-start gap-2">
        <a
          className={`${pharmacyControlClass} text-sm font-semibold text-[var(--clinical-primary-deep)] underline [overflow-wrap:anywhere]`}
          href={row.grlsUrl}
          target="_blank"
          rel="noreferrer"
        >
          Поиск МНН в ГРЛС
        </a>
        <a
          className={`${pharmacyControlClass} text-sm text-[var(--clinical-primary-deep)] underline [overflow-wrap:anywhere]`}
          href={row.rlsUrl}
          target="_blank"
          rel="noreferrer"
        >
          Каталог РЛС — текст сюда не скопирован
        </a>
        <a
          className={`${pharmacyControlClass} text-sm text-[var(--clinical-primary-deep)] underline [overflow-wrap:anywhere]`}
          href={row.vidalUrl}
          target="_blank"
          rel="noreferrer"
        >
          Каталог Видаль — текст сюда не скопирован
        </a>
      </div>
    </article>
  );
}

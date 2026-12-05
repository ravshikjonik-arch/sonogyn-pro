import { DRUG_CATEGORIES, DRUG_CATEGORY_ASSIGNMENT_NOTE } from "@/lib/pharmacy/categories";
import { isAnaferonMonograph, pilotMonographsByChapter } from "@/lib/pharmacy/pilot-monographs";

export function CategoryList() {
  return (
    <section className="space-y-4" aria-labelledby="pharmacy-categories-title">
      <h2 id="pharmacy-categories-title" className="text-xl font-black">
        Клинические полки
      </h2>
      <p className="max-w-2xl text-sm text-[var(--clinical-foreground-muted)]">{DRUG_CATEGORY_ASSIGNMENT_NOTE}</p>
      <ol className="grid gap-3 sm:grid-cols-2">
        {DRUG_CATEGORIES.map((category) => (
          <li
            key={category.code}
            className="rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] px-4 py-3"
          >
            <p className="font-bold">{category.titleRu}</p>
            <p className="mt-1 text-xs text-[var(--clinical-foreground-muted)]">
              Препараты не размечены. Код полки: {category.code}.
            </p>
          </li>
        ))}
      </ol>
      <section className="min-w-0 max-w-full space-y-3" aria-labelledby="pilot-table-count">
        <h3 id="pilot-table-count" className="text-lg font-black">
          В пилотной таблице — 20 карточек
        </h3>
        {pilotMonographsByChapter().map((group) => (
          <div key={group.letter} className="min-w-0 max-w-[390px]">
            <h4 className="text-sm font-bold">
              {group.letter} {group.title}
            </h4>
            <ul className="mt-2 space-y-2">
              {group.rows.map((row) => (
                <li key={row.tradeName} className="break-words text-sm [overflow-wrap:anywhere]">
                  <p>
                    <span className="font-semibold">{row.tradeName}</span>
                    {" — "}
                    {row.atcAsWritten}
                  </p>
                  {row.reviewNote ? (
                    <p
                      role={isAnaferonMonograph(row) ? "alert" : undefined}
                      className="mt-1 border border-[var(--clinical-primary)] bg-[var(--clinical-muted)] p-2 font-semibold leading-relaxed"
                    >
                      <span className="font-black">Замечание: </span>
                      {row.reviewNote}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </section>
  );
}

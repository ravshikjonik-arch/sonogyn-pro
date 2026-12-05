import { DRUG_CATEGORIES, DRUG_CATEGORY_ASSIGNMENT_NOTE } from "@/lib/pharmacy/categories";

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
    </section>
  );
}

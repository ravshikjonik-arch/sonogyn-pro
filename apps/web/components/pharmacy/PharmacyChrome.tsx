"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const LINKS = [
  { href: "/tools/pharmacy", label: "Поиск" },
  { href: "/tools/pharmacy/interactions", label: "Взаимодействия" },
  { href: "/tools/pharmacy/categories", label: "Категории" },
  { href: "/tools/pharmacy/pharmacist", label: "Фармацевт" },
];

export const pharmacyControlClass =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--clinical-primary)]";

export function PharmacyChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-6 overflow-x-clip px-4 py-8 lg:px-8" data-e2e-doctor-pharmacy>
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wide text-[var(--clinical-primary-deep)]">Реестр</p>
        <h1 className="text-3xl font-black tracking-tight">Аптека врача</h1>
        <p className="max-w-2xl text-sm text-[var(--clinical-foreground-muted)]">
          Регистрационная выгрузка Государственного реестра: торговое название, номер удостоверения и даты. Это не
          клиническое доказательство и не назначение.
        </p>
      </header>
      <nav aria-label="Разделы аптеки" className="flex flex-wrap gap-2">
        {LINKS.map((link) => {
          const current = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={current ? "page" : undefined}
              className={`${pharmacyControlClass} rounded-full border px-3 py-1 text-sm font-semibold ${
                current
                  ? "border-[var(--clinical-primary)] bg-[var(--clinical-muted)] text-[var(--clinical-primary-deep)]"
                  : "border-[var(--clinical-border)] bg-[var(--clinical-card)]"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
      {children}
      <p className="text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
        Справочно. Не является диагнозом и не является назначением. Интерпретацию выполняет лечащий специалист.
      </p>
    </div>
  );
}

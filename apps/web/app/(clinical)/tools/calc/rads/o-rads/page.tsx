import Link from "next/link";

import { OradsProFlow } from "@/components/calculators/orads/OradsProFlow";
import { CalculatorLandingShell } from "@/components/seo/CalculatorLandingShell";
import { ORADS_HUB_GROUPS } from "@/lib/nav/domain-hubs";
import { getCalculatorLandingContent } from "@/lib/seo/calculator-landing-content";
import { calculatorPageMetadata } from "@/lib/seo/calculator-seo-registry";

export const metadata = calculatorPageMetadata("/tools/calc/rads/o-rads");

const content = getCalculatorLandingContent("/tools/calc/rads/o-rads")!;

export default function OradsProPage() {
  return (
    <CalculatorLandingShell content={content}>
      <OradsProFlow />
      <div className="mx-auto max-w-4xl space-y-4 px-4 pb-10">
        {ORADS_HUB_GROUPS.map((group) => {
          const cards = group.cards.filter(
            (card) => card.href !== "/tools/o-rads" && card.href !== "/tools/calc/rads/o-rads",
          );
          if (cards.length === 0) return null;
          return (
            <section key={group.title}>
              <h2 className="px-1 text-sm font-semibold text-[var(--clinical-foreground-muted)]">{group.title}</h2>
              <ul className="mt-2 overflow-hidden rounded-2xl border border-[var(--clinical-border)]">
                {cards.map((card) => (
                  <li key={card.href} className="border-t border-[var(--clinical-border)] first:border-t-0">
                    <Link href={card.href} className="block px-4 py-3 hover:bg-[var(--clinical-muted)]">
                      <span className="block text-sm font-semibold">{card.title}</span>
                      <span className="mt-0.5 block text-xs text-[var(--clinical-foreground-muted)]">{card.description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </CalculatorLandingShell>
  );
}

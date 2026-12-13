import Link from "next/link";

const FEATURES = [
  "O-RADS · BI-RADS · TI-RADS",
  "Атласы и эхограммы",
  "Структурированные протоколы",
  "AI-помощник (черновик, не диагноз)",
] as const;

export function SiteHero() {
  return (
    <section className="relative bg-[var(--m-bg)]" aria-labelledby="site-hero-heading">
      <div className="grid min-h-[100svh] lg:grid-cols-[minmax(0,40rem)_minmax(0,1fr)]">
        <div className="flex flex-col justify-end px-5 pb-28 pt-28 md:px-10 lg:justify-center lg:pb-24 lg:pr-12 lg:pt-24">
          <p className="font-sans text-[11px] uppercase tracking-[0.18em] text-[var(--clinical-primary)]">
            Для врача УЗИ
          </p>
          <div className="mt-5 h-px w-14 bg-[var(--clinical-primary)]" />
          <h1
            id="site-hero-heading"
            className="mt-5 font-serif text-[42px] font-medium leading-[1.02] text-[var(--clinical-foreground)] sm:text-[56px] xl:text-[64px]"
          >
            <span className="block">От клинического вопроса —</span>
            <span className="mt-1 block italic">к готовому протоколу</span>
          </h1>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-[var(--clinical-foreground-muted)] md:text-[16px]">
            SonoGyn ведёт от задачи врача к нужному модулю: помощнику, клиническим рекомендациям,
            калькулятору, кейсам или шаблону заключения. Сначала клиническая задача, потом инструмент.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="#roles"
              className="rounded-full bg-[#C5A46D] px-6 py-3 text-sm font-medium text-[#101116]"
            >
              Выбрать маршрут
            </Link>
            <Link
              href="/tools"
              className="rounded-full border border-[color-mix(in_srgb,var(--clinical-primary)_40%,transparent)] px-6 py-3 text-sm text-[var(--clinical-foreground)]"
            >
              Рабочий стол
            </Link>
          </div>
        </div>

        <div className="relative min-h-[46vh] lg:min-h-screen">
          <img
            src="/marketing/hero-room.jpg"
            alt="Аппарат УЗИ"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[var(--m-bg)] via-transparent to-[var(--m-bg)]/20 lg:bg-gradient-to-r lg:from-[var(--m-bg)] lg:via-[var(--m-bg)]/15 lg:to-transparent"
            aria-hidden
          />
        </div>
      </div>

      <ul className="grid w-full grid-cols-2 gap-x-6 gap-y-5 border-t border-[var(--clinical-border)] bg-[var(--m-bg)]/95 px-5 py-6 backdrop-blur-md md:px-8 lg:absolute lg:inset-x-0 lg:bottom-0 lg:px-10 lg:pb-6 lg:grid-cols-4">
        {FEATURES.map((feature) => (
          <li key={feature} className="text-[13px] leading-snug text-[var(--clinical-foreground-muted)]">
            {feature}
          </li>
        ))}
      </ul>
    </section>
  );
}

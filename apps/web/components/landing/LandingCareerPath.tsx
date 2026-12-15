import Link from "next/link";

type LandingCareerPathProps = {
  isAuthenticated: boolean;
};

/** Роли и тарифы на главной показаны один раз: выше — роли, ниже — тарифы. */
export function LandingCareerPath({ isAuthenticated }: LandingCareerPathProps) {
  return (
    <section id="career-path" className="scroll-mt-24 text-center">
      <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">
        Три роли врача — в блоке выше. Состав и цена тарифа — в блоке ниже. Шкалы прогресса и очков на калькуляторах нет.
      </p>
      {!isAuthenticated ? (
        <p className="mt-4 text-sm">
          <Link href="/login" className="font-semibold text-[var(--clinical-primary-deep)] hover:underline">
            Уже есть аккаунт — войти
          </Link>
        </p>
      ) : null}
    </section>
  );
}

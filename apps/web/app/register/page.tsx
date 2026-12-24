import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Регистрация приостановлена",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <main className="sonogyn-auth-shell sonogyn-mesh-bg">
      <section className="w-full max-w-lg rounded-3xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-8 text-[var(--clinical-foreground)] shadow-sm">
        <h1 className="text-2xl font-semibold tracking-tight">Регистрация приостановлена</h1>
        <p className="mt-4 text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">
          Новые аккаунты сейчас не создаются: база аккаунтов ещё находится за пределами России (Supabase,
          регион eu-west-1), как указано в политике конфиденциальности. Сайтом и калькуляторами можно
          пользоваться без регистрации. Читать чат можно без входа. Писать коллегам — только после входа в
          уже существующий аккаунт. Уже зарегистрированный врач может войти.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/privacy"
            className="rounded-xl bg-[var(--clinical-primary)] px-4 py-2 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--clinical-primary)]"
          >
            Политика конфиденциальности
          </Link>
          <Link
            href="/login"
            className="rounded-xl border border-[var(--clinical-border)] px-4 py-2 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--clinical-primary)]"
          >
            Войти
          </Link>
        </div>
      </section>
    </main>
  );
}

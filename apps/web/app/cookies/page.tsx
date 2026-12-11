import type { Metadata } from "next";
import Link from "next/link";

import { LegalDocShell } from "@/components/legal/LegalDocShell";
import { LEGAL_EDITION_DATE_RU } from "@/lib/config/legal";
import { SUPPORT_EMAIL } from "@/lib/config/platform";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "Политика cookie",
  description: "Какие cookie использует SonoGyn Pro и как отключить аналитику.",
  path: "/cookies",
  skipCdsDisclaimer: true,
});

export default function CookiesPage() {
  return (
    <LegalDocShell
      title="Политика cookie"
      subtitle={`Редакция от ${LEGAL_EDITION_DATE_RU}. Нужные cookie для входа работают всегда. Аналитика — только после кнопки «Разрешить».`}
    >
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">1. Необходимые</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Cookie сессии нужны, чтобы врач оставался в кабинете после входа. Без них сессия не
          держится. Калькуляторы без входа эти cookie не требуют.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">2. Аналитика</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Яндекс.Метрика, Google Analytics и Firebase подключаются только после «Разрешить аналитику».
          «Только необходимые» сохраняет отказ. Пока счётчики на сайте не включены, баннер не
          показывается: спрашивать согласие не на что. Отзыв — кнопка «Настройки cookie» внизу главной.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">3. Чего нет</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Рекламных пикселей нет. Запись экрана в журнале ошибок выключена, пока её отдельно не
          включат. Номер карты в cookie не хранится.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">4. Вопросы</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Письмо на{" "}
          <a className="underline underline-offset-2" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          . Общие правила — в{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            политике конфиденциальности
          </Link>
          .
        </p>
      </section>
    </LegalDocShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";

import { LegalDocShell } from "@/components/legal/LegalDocShell";
import { LEGAL_EDITION_DATE_RU, LEGAL_OPERATOR_INN, LEGAL_OPERATOR_STATUS_RU } from "@/lib/config/legal";
import { SUPPORT_EMAIL } from "@/lib/config/platform";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "Пользовательское соглашение",
  description:
    "Условия использования SonoGyn Pro для врача: те же стороны, что в оферте, запрет идентификаторов пациента, справочные расчёты.",
  path: "/terms",
  skipCdsDisclaimer: true,
});

export default function TermsPage() {
  return (
    <LegalDocShell
      title="Пользовательское соглашение"
      subtitle={`Редакция от ${LEGAL_EDITION_DATE_RU}. Те же стороны и тот же контакт, что в оферте и политике.`}
    >
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">1. Стороны</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Оператор — {LEGAL_OPERATOR_STATUS_RU}, ИНН {LEGAL_OPERATOR_INN}. Пользователь — врач. Контакт:{" "}
          <a className="underline underline-offset-2" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">2. Назначение</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Веб-сервис даёт доступ к справочным калькуляторам и материалам. Сервис не оказывает медицинскую
          помощь и не ставит диагноз. Решение принимает врач. Расчёты — справочные.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">3. Регистрация и оплата</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Новая регистрация приостановлена, пока база аккаунтов находится в Supabase eu-west-1 (Ирландия).
          Уже созданный аккаунт можно использовать для входа. Оплата PRO приостановлена на условиях{" "}
          <Link href="/offer" className="underline underline-offset-2">
            оферты
          </Link>
          : когда она вернётся, доступ на 30 дней за 500 рублей без автоматического продления. Сейчас эта
          сумма не списывается.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">4. Идентификаторы пациента и материалы врача</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Не вводите имя, телефон, СНИЛС, полис ОМС и паспорт пациента. Материалы, которые врач публикует
          в сервисе (кейсы, комментарии), должны быть обезличены. Жалоба на материал — на{" "}
          <a className="underline underline-offset-2" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">5. Ответственность</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Решение принимает врач. Расчёты и материалы — справочные, они не заменяют клиническое решение.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">6. Документы</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Обработка данных — в{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            политике конфиденциальности
          </Link>
          . Предмет доступа и оплата — в{" "}
          <Link href="/offer" className="underline underline-offset-2">
            оферте
          </Link>
          . Дата редакции всех трёх документов: {LEGAL_EDITION_DATE_RU}.
        </p>
      </section>
    </LegalDocShell>
  );
}

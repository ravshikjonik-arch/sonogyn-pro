import type { Metadata } from "next";
import Link from "next/link";

import { LegalDocShell } from "@/components/legal/LegalDocShell";
import { LEGAL_EDITION_DATE_RU, LEGAL_OPERATOR_INN, LEGAL_OPERATOR_STATUS_RU } from "@/lib/config/legal";
import { SUPPORT_EMAIL } from "@/lib/config/platform";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "Публичная оферта",
  description:
    "Оферта на доступ врача к справочным калькуляторам и материалам SonoGyn Pro. Оплата приостановлена. Решение принимает врач.",
  path: "/offer",
  skipCdsDisclaimer: true,
});

export default function OfferPage() {
  return (
    <LegalDocShell
      title="Публичная оферта"
      subtitle={`Редакция от ${LEGAL_EDITION_DATE_RU}. Договор присоединения на использование веб-сервиса SonoGyn Pro.`}
    >
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">1. Стороны и предмет</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Оператор — {LEGAL_OPERATOR_STATUS_RU}, ИНН {LEGAL_OPERATOR_INN}. Контакт:{" "}
          <a className="underline underline-offset-2" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          . Пользователь — врач.
        </p>
        <p className="text-[var(--clinical-foreground-muted)]">
          Предмет — доступ врача к справочным калькуляторам и материалам. Сервис не оказывает медицинскую
          помощь, не ставит диагноз и не заменяет клиническое решение. Пока классификация функций
          интерпретации изображений и автоматических шкал RADS не завершена, эти функции не входят в
          оплачиваемый предмет. Решение принимает врач.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">2. Оплата приостановлена</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Оплата PRO приостановлена, пока база аккаунтов не будет в России и чек можно будет выдать в
          «Мой налог». Новые платежи не создаются. Когда оплата вернётся: 500 рублей за 30 дней, доступ
          заканчивается в конце оплаченного периода, карта сервисом не хранится, автоматического продления
          нет. Сейчас эти 500 рублей не списываются.
        </p>
        <p className="text-[var(--clinical-foreground-muted)]">
          Статус на витрине:{" "}
          <Link href="/pricing" className="underline underline-offset-2">
            тарифы
          </Link>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">3. Возврат — когда оплата вернётся</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Когда оплата снова будет приниматься: напишите на{" "}
          <a className="underline underline-offset-2" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>{" "}
          в течение 14 дней с даты платежа. Ответ — в течение 10 рабочих дней. Возврат тем же способом — в
          течение 10 рабочих дней после решения. Пока оплата приостановлена, этот пункт не применяется к
          новым списаниям: новых списаний нет.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">4. Данные пациентов</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Не вводите имя, телефон, СНИЛС, полис ОМС и паспорт пациента. Условия обработки данных врача — в{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            политике конфиденциальности
          </Link>
          . Новая регистрация приостановлена по той же причине, что указана в политике: база аккаунтов
          сейчас в Supabase eu-west-1 (Ирландия).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">5. Ответственность</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Решение принимает врач. Расчёты и материалы — справочные, они не заменяют клиническое решение.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">6. Редакция</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Дата редакции: {LEGAL_EDITION_DATE_RU}. Пользовательское соглашение — на{" "}
          <Link href="/terms" className="underline underline-offset-2">
            /terms
          </Link>
          .
        </p>
      </section>
    </LegalDocShell>
  );
}

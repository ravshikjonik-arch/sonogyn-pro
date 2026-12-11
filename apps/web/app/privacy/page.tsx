import type { Metadata } from "next";
import Link from "next/link";

import { LegalDocShell } from "@/components/legal/LegalDocShell";
import {
  LEGAL_EDITION_DATE_RU,
  LEGAL_OPERATOR_INN,
  LEGAL_OPERATOR_STATUS_RU,
  readLegalPublicProfile,
} from "@/lib/config/legal";
import { SUPPORT_EMAIL } from "@/lib/config/platform";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "Политика конфиденциальности",
  description:
    "Политика обработки персональных данных SonoGyn Pro (152-ФЗ). Сервис для врачей. Новая регистрация приостановлена, пока база аккаунтов вне России.",
  path: "/privacy",
  skipCdsDisclaimer: true,
});

export default function PrivacyPage() {
  const legal = readLegalPublicProfile();

  return (
    <LegalDocShell
      title="Политика конфиденциальности"
      subtitle={`Редакция от ${LEGAL_EDITION_DATE_RU}. Обработка персональных данных — по Федеральному закону № 152-ФЗ. SonoGyn Pro — сервис для врачей, не для пациентов.`}
    >
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">1. Оператор</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Оператор сервиса SonoGyn Pro — {LEGAL_OPERATOR_STATUS_RU}, ИНН {LEGAL_OPERATOR_INN}
          {legal.address ? `, адрес: ${legal.address}` : ""}.
        </p>
        <p className="text-[var(--clinical-foreground-muted)]">
          Вопросы по персональным данным и поддержка:{" "}
          <a className="underline underline-offset-2" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">2. Пациенты не являются пользователями</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Пользователь сервиса — врач или иной медицинский специалист. Не вводите имя пациента, телефон,
          СНИЛС, полис ОМС и паспортные данные. Калькуляторы, каталог клинических рекомендаций и поиск
          по аптеке не требуют учётной записи и не предназначены для хранения данных пациента.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">3. Какие данные собираются</h2>
        <ul className="list-disc space-y-1 pl-5 text-[var(--clinical-foreground-muted)]">
          <li>Email врача, имя, телефон — если врач его указал, специальность.</li>
          <li>Версия согласия с документами (дата и редакция, принятая при создании аккаунта).</li>
          <li>Необходимые cookies сессии.</li>
          <li>IP-адрес и user agent — для безопасности (ограничение частоты запросов и разбор инцидентов).</li>
        </ul>
        <p className="text-[var(--clinical-foreground-muted)]">
          Новые аккаунты сейчас не создаются. Платёжные записи не создаются, пока оплата приостановлена.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">4. Цели и основания (статья 6 152-ФЗ)</h2>
        <ul className="list-disc space-y-1 pl-5 text-[var(--clinical-foreground-muted)]">
          <li>
            Аккаунт врача, вход и исполнение оферты — согласие субъекта (часть 1 пункт 1 статьи 6) и
            исполнение договора, стороной которого является врач (часть 1 пункт 5 статьи 6).
          </li>
          <li>
            Журналы безопасности (IP, user agent) — осуществление прав и законных интересов оператора по
            защите сервиса, если это не нарушает права врача (часть 1 пункт 7 статьи 6).
          </li>
          <li>
            Аналитические cookies — только отдельное согласие (часть 1 пункт 1 статьи 6), после кнопки
            «Разрешить аналитику».
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">5. Сроки хранения</h2>
        <ul className="list-disc space-y-1 pl-5 text-[var(--clinical-foreground-muted)]">
          <li>Данные аккаунта — до удаления аккаунта по запросу врача.</li>
          <li>Журналы безопасности — 90 дней.</li>
          <li>Платёжные записи не создаются, пока оплата приостановлена.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">6. Где лежит база и почему регистрация закрыта</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Основная база аккаунтов сегодня — Supabase, регион eu-west-1 (Ирландия). Фронтенд обслуживает
          Vercel, регион Frankfurt (fra1). Размещение базы персональных данных граждан РФ за пределами
          России не выполняет требование части 5 статьи 18 152-ФЗ. Поэтому новая регистрация
          приостановлена. База не перенесена в Россию: эта политика не утверждает обратное.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">7. Кто обрабатывает данные</h2>
        <ul className="list-disc space-y-1 pl-5 text-[var(--clinical-foreground-muted)]">
          <li>Vercel — фронтенд, регион Frankfurt (fra1).</li>
          <li>Supabase — база аккаунтов, Ирландия (eu-west-1).</li>
          <li>ЮKassa — не используется, пока оплата приостановлена.</li>
          <li>
            Яндекс Метрика, Google Analytics и Firebase — только после согласия «Разрешить аналитику».
            Кнопка «Только необходимые» эти счётчики не включает.
          </li>
          <li>Sentry — если события об ошибках действительно отправляются.</li>
          <li>
            Иностранные языковые модели (Perplexity, OpenRouter) не используются, пока выключен
            FOREIGN_LLM_ENABLED. Локальный контур Colibri по умолчанию тоже выключен.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">8. Права врача</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Можно запросить доступ, исправление, удаление и отозвать согласие. Пишите на{" "}
          <a className="underline underline-offset-2" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
          . Ответ — в течение 10 рабочих дней. Отписка от писем о кабинете и курсах — кнопкой в самом
          письме: отказ сохраняется сразу и останавливает также SMS и Telegram об этих сообщениях. Если
          ссылки в письме нет, откройте страницу{" "}
          <Link href="/unsubscribe" className="underline underline-offset-2">
            отписки
          </Link>
          . Отзыв согласия, без которого аккаунт не может работать, прекращает доступ к кабинету. Уже
          созданный аккаунт при этом не удаляется автоматически: удаление выполняется по отдельному запросу.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">9. Cookies</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Необходимые cookies сессии ставятся всегда: без них нельзя войти. Аналитические cookies
          (Яндекс Метрика, Google Analytics, Firebase) загружаются только после кнопки «Разрешить
          аналитику». «Только необходимые» сохраняет отказ и не загружает Метрику, Google Analytics и
          Firebase. Подробности — в{" "}
          <Link href="/cookies" className="underline underline-offset-2">
            политике cookie
          </Link>
          .
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">10. Редакция</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Дата редакции: {LEGAL_EDITION_DATE_RU}. См. также{" "}
          <Link href="/offer" className="underline underline-offset-2">
            оферту
          </Link>{" "}
          и{" "}
          <Link href="/terms" className="underline underline-offset-2">
            пользовательское соглашение
          </Link>
          .
        </p>
      </section>
    </LegalDocShell>
  );
}

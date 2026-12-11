import type { Metadata } from "next";

import { LegalDocShell } from "@/components/legal/LegalDocShell";
import { SUPPORT_EMAIL } from "@/lib/config/platform";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "Отписка от писем",
  description: "Как перестать получать письма SonoGyn Pro о кабинете и курсах.",
  path: "/unsubscribe",
  skipCdsDisclaimer: true,
});

export default function UnsubscribePage() {
  const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Отписка от писем SonoGyn Pro")}`;

  return (
    <LegalDocShell
      title="Отписка от писем"
      subtitle="Рекламной рассылки нет. Письма уходят только о кабинете, курсе или шаге профиля."
    >
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Как отписаться</h2>
        <p className="text-[var(--clinical-foreground-muted)]">
          Напишите на{" "}
          <a className="underline underline-offset-2" href={mailto}>
            {SUPPORT_EMAIL}
          </a>{" "}
          с темой «Отписка» и укажите email, на который приходят письма. После обработки новые письма о
          курсах и шагах профиля на этот адрес не отправляются. Письмо для входа остаётся: без него
          кабинет не восстановить.
        </p>
        <p className="text-[var(--clinical-foreground-muted)]">
          Удаление аккаунта — отдельным письмом на тот же адрес с темой «Удаление данных». Аккаунт сам
          не удаляется.
        </p>
      </section>
    </LegalDocShell>
  );
}

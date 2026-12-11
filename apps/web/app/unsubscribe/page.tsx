import type { Metadata } from "next";

import { UnsubscribeConfirm } from "@/components/legal/UnsubscribeConfirm";
import { LegalDocShell } from "@/components/legal/LegalDocShell";
import { SUPPORT_EMAIL } from "@/lib/config/platform";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "Отписка от писем",
  description: "Как перестать получать письма SonoGyn Pro о кабинете и курсах.",
  path: "/unsubscribe",
  skipCdsDisclaimer: true,
});

type Props = { searchParams: Promise<{ token?: string }> };

export default async function UnsubscribePage({ searchParams }: Props) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : "";
  const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Отписка от писем SonoGyn Pro")}`;

  return (
    <LegalDocShell
      title="Отписка от писем"
      subtitle="Рекламной рассылки нет. Письма уходят только о кабинете, курсе или шаге профиля."
    >
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Как отписаться</h2>
        {token ? (
          <UnsubscribeConfirm token={token} />
        ) : (
          <p className="text-[var(--clinical-foreground-muted)]">
            Откройте ссылку «Отписаться» в письме: отказ сохранится сразу, без этого ящика. Если ссылки
            нет, напишите на{" "}
            <a className="underline underline-offset-2" href={mailto}>
              {SUPPORT_EMAIL}
            </a>{" "}
            с темой «Отписка» и укажите адрес, на который приходят письма.
          </p>
        )}
        <p className="text-[var(--clinical-foreground-muted)]">
          Письмо для входа остаётся: без него кабинет не восстановить. Удаление аккаунта — отдельным
          письмом на тот же адрес с темой «Удаление данных».
        </p>
      </section>
    </LegalDocShell>
  );
}

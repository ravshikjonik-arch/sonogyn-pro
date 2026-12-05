import Link from "next/link";

import { PaywallCareerBanner } from "@/components/career/PaywallCareerBanner";
import { Button } from "@/components/ui/button";
import { PAYMENT_PAUSED_MESSAGE } from "@/lib/payment/payment-paused";

/** PRO checkout is closed. /profile/pro re-exports this page. */
export default function PaywallPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-16">
      <PaywallCareerBanner />

      <header className="space-y-3">
        <h1 className="text-3xl font-black tracking-tight text-[var(--clinical-foreground)]">
          Оплата PRO приостановлена
        </h1>
        <p className="text-sm leading-relaxed text-[var(--clinical-foreground-muted)]">
          {PAYMENT_PAUSED_MESSAGE} Платёж не создаётся. Уже зарегистрированный врач может войти как раньше.
          Справочные калькуляторы, каталог рекомендаций и поиск по аптеке остаются доступны.
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/offer">Оферта</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/login">Войти</Link>
        </Button>
      </div>
    </div>
  );
}

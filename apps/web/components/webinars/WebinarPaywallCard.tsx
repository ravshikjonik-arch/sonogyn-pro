import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PAYMENT_PAUSED_MESSAGE } from "@/lib/payment/payment-paused";

type Props = {
  courseId: string;
  courseTitle: string;
  lessonTitle: string;
  priceRub: number;
  scheduledAt: string | null;
};

function formatWhen(iso: string | null): string {
  if (!iso) return "Дата уточняется";
  return new Date(iso).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function WebinarPaywallCard({ courseId, courseTitle, lessonTitle, priceRub, scheduledAt }: Props) {

  return (
    <div className="mx-auto max-w-lg space-y-4 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-8 text-center shadow-lg">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--clinical-primary-deep)]">Платный вебинар</p>
      <h1 className="text-xl font-semibold">{lessonTitle}</h1>
      <p className="text-sm text-[var(--clinical-foreground-muted)]">{courseTitle}</p>
      <p className="text-sm">{formatWhen(scheduledAt)}</p>
      <p className="text-2xl font-bold">{priceRub.toLocaleString("ru-RU")} ₽</p>
      <p className="text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
        {PAYMENT_PAUSED_MESSAGE} Сейчас эта сумма не списывается.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button variant="outline" asChild>
          <Link href="/offer">Оферта</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href={`/tools/refs/courses/${courseId}`}>О курсе</Link>
        </Button>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";

/** Подсказка для локальной машины, если SMS не настроен. Не для production-сборки. */
export function PhoneAuthSetupHintDev() {
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
      <p className="font-semibold">SMS на этом компьютере не подключены</p>
      <p className="mt-2 text-xs">
        Для входа врача используйте почту или Telegram. Настройку SMS делайте в локальном файле окружения, не на
        публичной странице.
      </p>
      <ul className="mt-2 list-inside list-disc space-y-1 text-xs">
        <li>
          <Link href="/register?method=email" className="font-semibold underline">
            Вход по Email
          </Link>
        </li>
        <li>
          <Link href="/register?method=telegram" className="font-semibold underline">
            Вход через Telegram
          </Link>
        </li>
      </ul>
    </div>
  );
}

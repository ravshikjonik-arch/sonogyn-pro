"use client";

type SocialAuthSetupHintProps = {
  /** Legacy: Google больше не предлагается в UI (199-ФЗ). */
  showGoogle?: boolean;
  /** Подсказка по Яндекс ID после ошибки OAuth. */
  showRussianIdp?: boolean;
};

export function SocialAuthSetupHint({ showGoogle, showRussianIdp }: SocialAuthSetupHintProps) {
  if (!showGoogle && !showRussianIdp) return null;

  if (showRussianIdp) {
    if (process.env.NODE_ENV === "production") {
      return (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
          <p className="font-semibold">Вход через Яндекс не прошёл</p>
          <p className="mt-2 text-xs">Войдите по почте или через Telegram.</p>
        </div>
      );
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { SocialAuthSetupHintDev } = require("./SocialAuthSetupHintDev") as typeof import("./SocialAuthSetupHintDev");
    return <SocialAuthSetupHintDev />;
  }

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
      <p className="font-semibold">Google отключён</p>
      <p className="mt-2 text-xs">
        Вход через Google для врачей из РФ не используется. Выберите почту, телефон, Яндекс или Telegram.
      </p>
    </div>
  );
}

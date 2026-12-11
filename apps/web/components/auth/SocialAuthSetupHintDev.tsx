"use client";

import { supabaseOAuthCallbackUrl } from "@/lib/auth/social-auth-domains";

/** Подсказка для локальной настройки Яндекс ID. В боевой скрипт не входит. */
export function SocialAuthSetupHintDev() {
  const callback = supabaseOAuthCallbackUrl();
  const appOrigin =
    (typeof process !== "undefined" && process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "")) ||
    "https://sonogyn-pro.ru";
  const yandexUserinfo = `${appOrigin}/api/auth/yandex/userinfo`;

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
      <p className="font-semibold">Яндекс ID — если вход оборвался</p>
      <p className="mt-2 text-xs">Проверьте провайдера входа и адрес возврата в настройках Яндекса.</p>
      <pre className="mt-2 overflow-x-auto rounded-lg bg-white/70 p-2 text-[10px] dark:bg-black/20">{yandexUserinfo}</pre>
      <pre className="mt-1 overflow-x-auto rounded-lg bg-white/70 p-2 text-[10px] dark:bg-black/20">{callback}</pre>
    </div>
  );
}

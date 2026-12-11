"use client";

/** Локальная подсказка по настройке входа. В production-сборку не входит. */

import { useEffect, useState } from "react";
import Link from "next/link";

type AuthStatus = {
  ok?: boolean;
  appOrigin?: string;
  issues?: string[];
  features?: {
    smtpConfigured?: boolean;
  };
};

export function AuthSetupBannerDev() {
  const [status, setStatus] = useState<AuthStatus | null>(null);

  useEffect(() => {
    void fetch("/api/auth/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((json: AuthStatus) => setStatus(json))
      .catch(() => setStatus(null));
  }, []);

  if (!status) return null;

  const isBrowserLocal =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
  const appOrigin = status.appOrigin ?? "";
  const issues = status.issues ?? [];
  const blockingIssues = issues.filter(
    (issue) => !issue.includes("AUTH_EMAIL_ONLY") && !issue.includes("SMS и Google отключены"),
  );

  if (isBrowserLocal) {
    return (
      <div className="mb-4 rounded-2xl border border-sky-300 bg-sky-50 p-4 text-sm text-sky-950 dark:border-sky-800 dark:bg-sky-950/30 dark:text-sky-100">
        <p className="font-semibold">Локальная разработка · регистрация по Email</p>
        <ul className="mt-2 list-inside list-disc space-y-1 text-xs">
          <li>
            Сейчас origin: <span className="font-mono">{appOrigin || "http://localhost:3000"}</span>
          </li>
          <li>В Supabase → Authentication → URL Configuration укажите боевой адрес сайта, не localhost.</li>
          <li>Письмо подтверждения должно быть включено.</li>
          {status.features?.smtpConfigured === false ? (
            <li className="text-amber-900 dark:text-amber-200">Почта с сервера не настроена.</li>
          ) : (
            <li>Почта с сервера настроена.</li>
          )}
        </ul>
        <div className="mt-3 text-xs font-semibold">
          <Link href="/register?method=email" className="underline">
            Регистрация по Email
          </Link>
        </div>
      </div>
    );
  }

  if (status.ok || blockingIssues.length === 0) return null;

  return (
    <div className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
      <p className="font-semibold">Вход на этом компьютере настроен не до конца</p>
      <ul className="mt-2 list-inside list-disc space-y-1 text-xs">
        {blockingIssues.map((issue) => (
          <li key={issue}>{issue}</li>
        ))}
      </ul>
      <Link href="/register?method=email" className="mt-2 inline-block text-xs font-semibold underline">
        Регистрация по Email
      </Link>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  ANALYTICS_CONSENT_REOPEN_EVENT,
  hasAnalyticsConsentGranted,
  persistAnalyticsConsentAudit,
  readAnalyticsConsent,
  shouldOfferAnalyticsConsent,
  writeAnalyticsConsent,
  type AnalyticsConsent,
} from "@/lib/privacy/analytics-consent";

/**
 * Баннер согласий: YM / GA / Firebase только после «Разрешить».
 * Необходимые cookies сессии не требуют баннера.
 */
export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function syncOpen() {
      if (!shouldOfferAnalyticsConsent()) {
        setVisible(false);
        return;
      }
      setVisible(readAnalyticsConsent() == null);
    }
    syncOpen();

    function onReopen() {
      if (!shouldOfferAnalyticsConsent()) return;
      setVisible(true);
    }
    window.addEventListener(ANALYTICS_CONSENT_REOPEN_EVENT, onReopen);
    return () => window.removeEventListener(ANALYTICS_CONSENT_REOPEN_EVENT, onReopen);
  }, []);

  function choose(value: AnalyticsConsent) {
    writeAnalyticsConsent(value);
    persistAnalyticsConsentAudit(value);
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Согласие на аналитические cookies"
      className="fixed inset-x-0 bottom-0 z-[80] box-border max-w-full border-t border-[var(--clinical-border)] bg-[var(--clinical-card)]/95 p-4 shadow-[0_-8px_32px_rgba(0,0,0,0.25)] backdrop-blur-md"
    >
      <div className="mx-auto flex w-full min-w-0 max-w-4xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="min-w-0 break-words text-sm leading-6 text-[var(--clinical-foreground)] [overflow-wrap:anywhere]">
          Мы используем необходимые cookies для входа. Аналитика (Яндекс.Метрика / GA / Firebase) —
          только с вашего согласия. Подробнее в{" "}
          <Link href="/privacy" className="font-medium underline underline-offset-2">
            политике конфиденциальности
          </Link>{" "}
          и в{" "}
          <Link href="/cookies" className="font-medium underline underline-offset-2">
            политике cookie
          </Link>
          .
        </p>
        <div className="flex min-w-0 max-w-full flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => choose("denied")}>
            Только необходимые
          </Button>
          <Button type="button" size="sm" onClick={() => choose("granted")}>
            Разрешить аналитику
          </Button>
        </div>
      </div>
    </div>
  );
}

/** For tests / diagnostics — not rendered. */
export function analyticsConsentGrantedForClient(): boolean {
  return hasAnalyticsConsentGranted();
}

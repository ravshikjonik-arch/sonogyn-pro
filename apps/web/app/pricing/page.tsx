import { Check } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SUPPORT_EMAIL } from "@/lib/config/platform";
import { PAYMENT_PAUSED_MESSAGE } from "@/lib/payment/payment-paused";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

import type { Metadata } from "next";

export const metadata: Metadata = buildPublicMetadata({
  title: "Тарифы",
  description: "Оплата PRO приостановлена. Справочные калькуляторы и материалы доступны. 500 ₽ / 30 дней сейчас не списываются.",
  path: "/pricing",
  skipCdsDisclaimer: true,
});

/**
 * Витрина. Оплата не запускается: 500 ₽ / 30 дней — цена на будущее, без автопродления.
 */
export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[var(--clinical-canvas)] text-[var(--clinical-foreground)]">
      <header className="border-b border-[var(--clinical-border)] bg-[var(--clinical-header)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link href="/" className="text-sm font-semibold">
            ← На главную
          </Link>
          <nav className="flex gap-2" aria-label="Вход">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Войти</Link>
            </Button>
          </nav>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-5xl px-4 py-16">
        <div className="mb-12 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--clinical-foreground)] sm:text-4xl">
            Тарифы
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-[var(--clinical-foreground-muted)]">
            {PAYMENT_PAUSED_MESSAGE} Справочные калькуляторы, каталог рекомендаций и поиск по аптеке
            остаются доступны. Автоматического продления нет.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          <Card className="border-[var(--clinical-border)]">
            <CardHeader>
              <CardTitle>Справочный доступ</CardTitle>
              <CardDescription>Калькуляторы, каталог рекомендаций и поиск по аптеке без нового аккаунта.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-[var(--clinical-foreground-muted)]">
              {["Калькуляторы", "Каталог клинических рекомендаций", "Поиск по аптеке"].map((item) => (
                <div key={item} className="flex gap-2">
                  <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                  <span>{item}</span>
                </div>
              ))}
            </CardContent>
            <CardContent className="space-y-4 border-t border-[var(--clinical-border)] pt-6">
              <Button variant="secondary" className="w-full" asChild>
                <Link href="/home">Открыть справочные инструменты</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-[var(--clinical-primary)] shadow-lg shadow-blue-900/5">
            <CardHeader>
              <CardTitle className="text-[var(--clinical-primary-deep)]">PRO</CardTitle>
              <CardDescription>Оплата приостановлена. Сейчас ничего не списывается.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-[var(--clinical-foreground-muted)]">
              <p>
                Когда оплата вернётся, цена будет 500 ₽ за 30 дней. Эта сумма сейчас не списывается.
                Доступ заканчивается в конце оплаченного периода. Карта сервисом не хранится.
                Автоматического продления нет.
              </p>
            </CardContent>
            <CardContent className="space-y-4 border-t border-[var(--clinical-border)] pt-6">
              <Button variant="outline" className="w-full" asChild>
                <Link href="/offer">Условия в оферте</Link>
              </Button>
              <p className="text-center text-xs text-[var(--clinical-foreground-muted)]">
                Вопросы: {SUPPORT_EMAIL}. Кнопки оплаты нет.
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

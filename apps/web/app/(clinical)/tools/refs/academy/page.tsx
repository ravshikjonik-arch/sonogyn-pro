import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { AcademyLabClient } from "@/components/education/academy/AcademyLabClient";
import { Button } from "@/components/ui/button";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata: Metadata = buildPublicMetadata({
  title: "Academy · учебный прототип",
  description:
    "Маршрут врача: калькулятор O-RADS, вопрос с источником, повтор ошибки, синтетический сценарий и русские подписи таза.",
  path: "/tools/refs/academy",
});

export default function AcademyLabPage() {
  return (
    <div className="px-4 py-10 pb-24 lg:px-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-4">
          <Button variant="ghost" size="sm" asChild className="-ml-2">
            <Link href="/tools/refs/quiz-hub">
              <ArrowLeft className="mr-1 h-4 w-4" aria-hidden />
              Клинические задачи
            </Link>
          </Button>
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight">Academy</h1>
            <p className="text-sm text-[var(--clinical-foreground-muted)]">
              Учебный прототип для врача. Это не заключение и не клиническая рекомендация. Журнал часов в браузере
              свидетельством НМО не является.
            </p>
          </div>
        </header>
        <AcademyLabClient />
      </div>
    </div>
  );
}

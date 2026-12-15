import { Suspense } from "react";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

import { EvidenceAssistantWorkspace } from "@/components/evidence/EvidenceAssistantWorkspace";

export const metadata = buildPublicMetadata({
  title: "ИИ-ассистент по источникам",
  description: "Поиск по клиническим рекомендациям Минздрава, PubMed, Cochrane и Europe PMC. Справочно, не диагноз.",
  path: "/tools/refs/evidence-assistant",
});

export default function EvidenceAssistantPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-[var(--clinical-foreground-muted)]">Загрузка…</div>}>
      <EvidenceAssistantWorkspace />
    </Suspense>
  );
}

import { EvidenceAssistantWorkspace } from "@/components/evidence/EvidenceAssistantWorkspace";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata = buildPublicMetadata({
  title: "ИИ-ассистент по источникам",
  description: "Поиск по клиническим рекомендациям, PubMed и Cochrane. Справочно, не диагноз.",
  path: "/evidence-assistant",
});

export default function EvidenceAssistantLegacyPage() {
  return <EvidenceAssistantWorkspace />;
}

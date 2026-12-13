import { ClinicalDomainHub } from "@/components/clinical/ClinicalDomainHub";
import { ULTRASOUND_GROUPS } from "@/lib/nav/domain-hubs";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata = buildPublicMetadata({
  title: "Кабинет врача УЗИ",
  description:
    "Шкалы O-RADS, BI-RADS, TI-RADS и IOTA, атласы, протоколы и гайды. Справочно, не диагноз.",
  path: "/tools/ultrasound",
});

export default function UltrasoundHubPage() {
  return (
    <ClinicalDomainHub
      title="Я врач УЗИ"
      description="Шкалы, атласы срезов, протоколы и гайды. Категорию считает локальный движок, решение остаётся за врачом."
      groups={ULTRASOUND_GROUPS}
      backHref="/tools"
      backLabel="← Три роли"
    />
  );
}

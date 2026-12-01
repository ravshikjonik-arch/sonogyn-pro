import { ClinicalGuidelinesCatalog } from "@/components/guidelines/ClinicalGuidelinesWidget";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata = buildPublicMetadata({
  title: "Клинические рекомендации и приказы",
  description:
    "Каталог клинических рекомендаций Минздрава РФ (рубрикатор cr.minzdrav.gov.ru), приказы ДЗМ и протоколы — поиск и ссылки на официальные документы.",
  path: "/tools/refs/guidelines",
});

export default function GuidelinesPage() {
  return <ClinicalGuidelinesCatalog />;
}

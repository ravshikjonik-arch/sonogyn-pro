import { LymphNodeWorksheet } from "@/components/lymph-node/LymphNodeWorksheet";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata = buildPublicMetadata({
  title: "Лимфоузлы",
  description: "Бланк врача. Детектор не подключён.",
  path: "/tools/lymph-node",
  keywords: ["лимфоузлы", "УЗИ", "бланк врача"],
  skipCdsDisclaimer: true,
});

export default function LymphNodePage() {
  return <LymphNodeWorksheet />;
}

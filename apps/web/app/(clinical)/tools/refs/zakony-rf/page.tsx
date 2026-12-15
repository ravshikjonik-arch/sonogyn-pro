import { ZakonyRfCatalog } from "./ZakonyRfCatalog";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata = buildPublicMetadata({
  title: "Законы РФ",
  description:
    "Справочник федеральных законов по здравоохранению со ссылками на официальные карточки pravo.gov.ru. Текст закона на сайте не хранится.",
  path: "/tools/refs/zakony-rf",
});

export default function ZakonyRfPage() {
  return <ZakonyRfCatalog />;
}

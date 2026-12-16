import { ZakonyRfCatalog } from "./ZakonyRfCatalog";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata = buildPublicMetadata({
  title: "Законы РФ",
  description:
    "Справочник федеральных законов по здравоохранению. Текст открывается на странице с официального портала pravo.gov.ru. Это не юридическое заключение.",
  path: "/tools/refs/zakony-rf",
});

export default function ZakonyRfPage() {
  return <ZakonyRfCatalog />;
}

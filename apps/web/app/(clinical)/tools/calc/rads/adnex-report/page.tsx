import { ReportWorkspace } from "@/components/reports/ReportWorkspace";
import { buildPublicMetadata } from "@/lib/seo/build-public-metadata";

export const metadata = buildPublicMetadata({
  title: "Протокол придатков",
  description:
    "Черновик описания придатков по O-RADS. Справочно, не диагноз. Решение за врачом.",
  path: "/tools/calc/rads/adnex-report",
});

export default function AdnexReportPage() {
  return <ReportWorkspace />;
}

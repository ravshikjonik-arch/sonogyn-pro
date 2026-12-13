import { CtgIntelligencePanel } from "@/components/calculators/obstetric/CtgIntelligencePanel";
import { calculatorPageMetadata } from "@/lib/seo/calculator-seo-registry";

export const metadata = calculatorPageMetadata("/tools/calc/ob/ctg");

export default function CtgPage() {
  return <CtgIntelligencePanel />;
}

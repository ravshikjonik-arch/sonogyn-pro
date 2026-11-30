import type { ReactNode } from "react";

import { calculatorPageMetadata } from "@/lib/seo/calculator-seo-registry";

export const metadata = calculatorPageMetadata("/tools/calc/ob/pph");

export default function PphCalcLayout({ children }: { children: ReactNode }) {
  return children;
}
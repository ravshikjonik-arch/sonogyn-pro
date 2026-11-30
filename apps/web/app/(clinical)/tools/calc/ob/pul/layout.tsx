import type { ReactNode } from "react";

import { calculatorPageMetadata } from "@/lib/seo/calculator-seo-registry";

export const metadata = calculatorPageMetadata("/tools/calc/ob/pul");

export default function PulCalcLayout({ children }: { children: ReactNode }) {
  return children;
}
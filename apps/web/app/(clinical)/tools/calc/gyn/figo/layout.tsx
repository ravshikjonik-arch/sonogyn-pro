import type { ReactNode } from "react";

import { calculatorPageMetadata } from "@/lib/seo/calculator-seo-registry";

export const metadata = calculatorPageMetadata("/tools/calc/gyn/figo");

export default function FigoStagingCalcLayout({ children }: { children: ReactNode }) {
  return children;
}
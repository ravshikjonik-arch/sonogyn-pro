import type { ReactNode } from "react";

import { calculatorPageMetadata } from "@/lib/seo/calculator-seo-registry";

export const metadata = calculatorPageMetadata("/tools/calc/gyn/lab-indices");

export default function LabIndicesCalcLayout({ children }: { children: ReactNode }) {
  return children;
}
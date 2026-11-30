import type { ReactNode } from "react";

import { calculatorPageMetadata } from "@/lib/seo/calculator-seo-registry";

export const metadata = calculatorPageMetadata("/tools/calc/gyn/roma");

export default function RomaCalcLayout({ children }: { children: ReactNode }) {
  return children;
}
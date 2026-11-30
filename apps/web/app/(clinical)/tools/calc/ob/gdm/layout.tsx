import type { ReactNode } from "react";

import { calculatorPageMetadata } from "@/lib/seo/calculator-seo-registry";

export const metadata = calculatorPageMetadata("/tools/calc/ob/gdm");

export default function GdmCalcLayout({ children }: { children: ReactNode }) {
  return children;
}
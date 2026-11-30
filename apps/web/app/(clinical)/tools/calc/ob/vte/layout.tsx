import type { ReactNode } from "react";

import { calculatorPageMetadata } from "@/lib/seo/calculator-seo-registry";

export const metadata = calculatorPageMetadata("/tools/calc/ob/vte");

export default function VteObCalcLayout({ children }: { children: ReactNode }) {
  return children;
}
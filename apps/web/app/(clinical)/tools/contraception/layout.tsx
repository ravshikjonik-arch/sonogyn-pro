import type { ReactNode } from "react";

import { calculatorPageMetadata } from "@/lib/seo/calculator-seo-registry";

export const metadata = calculatorPageMetadata("/tools/contraception");

export default function ContraceptionLayout({ children }: { children: ReactNode }) {
  return children;
}
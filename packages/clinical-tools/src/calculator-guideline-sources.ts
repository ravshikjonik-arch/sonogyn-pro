import { clinicalSourceLinks, type ClinicalSourceLink } from "./clinical-registry";

export type GuidelineSourceLink = ClinicalSourceLink;

/** Публичные гайдлайны и рефераты (App Store 1.4.1 · web + mobile). */
export const CALCULATOR_GUIDELINE_SOURCES: Record<string, GuidelineSourceLink[]> = {
  bishop: [
    { label: "ACOG — индукция родов (клинический контекст)", href: "https://www.acog.org/clinical/clinical-guidance" },
    { label: "ISUOG — practice guidelines (obstetric US)", href: "https://www.isuog.org/clinical-resources/isuog-guidelines.html" },
  ],
  vbac: [
    { label: "ACOG — TOLAC / VBAC", href: "https://www.acog.org/clinical/clinical-guidance" },
    { label: "Акушерский хаб SonoGyn Pro", href: "https://sonogyn-pro.ru/tools/calc/ob" },
  ],
  "fetal-weight": clinicalSourceLinks("fetal-weight"),
  "o-rads": [
    { label: "ACR O-RADS US v2022", href: "https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/O-RADS" },
    { label: "Реферат O-RADS US · SonoGyn Pro", href: "https://sonogyn-pro.ru/tools/refs/orads-guide" },
    { label: "IOTA — ADNEX / Simple Rules", href: "https://pubmed.ncbi.nlm.nih.gov/23896425/" },
  ],
  iota: [
    { label: "IOTA ADNEX model", href: "https://pubmed.ncbi.nlm.nih.gov/23896425/" },
    { label: "IOTA Simple Rules (consensus)", href: "https://pubmed.ncbi.nlm.nih.gov/26442448/" },
    { label: "ACR O-RADS US v2022", href: "https://www.acr.org/Clinical-Resources/Clinical-Tools-and-Reference/Reporting-and-Data-Systems/O-RADS" },
  ],
  "bi-rads": clinicalSourceLinks("bi-rads"),
  "ti-rads": [
    ...clinicalSourceLinks("ti-rads"),
    {
      label: "ETA, страница общества. Текст EU-TIRADS в движке: Russ 2017 и ETA 2023, без отдельного DOI в коде.",
      href: "https://eta-website.org",
    },
  ],
  endometrium: [
    { label: "ISUOG — sonographic assessment of the endometrium (2024)", href: "https://www.isuog.org/clinical-resources/isuog-guidelines.html" },
    { label: "IETA consensus (endometrial morphology)", href: "https://pubmed.ncbi.nlm.nih.gov/29504838/" },
  ],
  elastography: [
    { label: "WFUMB — strain elastography (overview)", href: "https://pubmed.ncbi.nlm.nih.gov/" },
  ],
  fmf: [
    { label: "Fetal Medicine Foundation", href: "https://www.fetalmedicine.org" },
    { label: "ISUOG — 11–14 week ultrasound scan (2024)", href: "https://www.isuog.org/clinical-resources/isuog-guidelines.html" },
    { label: "FMF · комната SonoGyn Pro", href: "https://sonogyn-pro.ru/tools/fmf" },
  ],
  "ga-crl": clinicalSourceLinks("ga-crl"),
};

export function getCalculatorGuidelineSources(calculatorId: string): GuidelineSourceLink[] {
  return CALCULATOR_GUIDELINE_SOURCES[calculatorId] ?? [];
}
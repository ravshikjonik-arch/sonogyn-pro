import { isOnTopic } from "../../clinical-guidelines/src/query-relevance";

import type { EvidenceProviderId, EvidenceRecord } from "./types";

export const KR_SECTION_HEADING = "Клинические рекомендации Минздрава РФ";
export const INTL_SECTION_HEADING = "Cochrane, PubMed и международные гайдлайны";

const INTL_PROVIDERS = new Set<EvidenceProviderId>([
  "pubmed",
  "europe_pmc",
  "cochrane",
  "openalex",
  "doaj",
  "semantic_scholar",
  "clinical_trials",
  "epistemonikos",
  "who",
  "nice",
  "ema",
  "rcog",
]);

const PROVIDER_LABEL: Partial<Record<EvidenceProviderId, string>> = {
  pubmed: "PubMed",
  europe_pmc: "Europe PMC",
  cochrane: "Cochrane",
  openalex: "OpenAlex",
  doaj: "DOAJ",
  semantic_scholar: "Semantic Scholar",
  clinical_trials: "ClinicalTrials.gov",
  epistemonikos: "Epistemonikos",
  who: "WHO",
  nice: "NICE",
  ema: "EMA",
  rcog: "RCOG",
  static_corpus: "Международный ориентир",
};

export function isRussianKrRecord(record: EvidenceRecord): boolean {
  if (record.provider === "kr_mz_rf") return true;
  if (record.provider !== "medical_vault") return false;
  return /КР МЗ|клиническ(?:ая|ие) рекомендац|cr\.minzdrav|apicr\.minzdrav/i.test(
    `${record.title} ${record.url}`,
  );
}

export function recordHaystack(record: EvidenceRecord): string {
  return [record.title, record.abstract, record.section, record.quote, record.journal]
    .filter(Boolean)
    .join(" ");
}

export function partitionAnswerRecords(
  query: string,
  records: EvidenceRecord[],
): { kr: EvidenceRecord[]; international: EvidenceRecord[] } {
  const kr: EvidenceRecord[] = [];
  const international: EvidenceRecord[] = [];
  for (const record of records) {
    if (!isOnTopic(query, recordHaystack(record))) continue;
    if (isRussianKrRecord(record)) kr.push(record);
    else if (INTL_PROVIDERS.has(record.provider) || record.provider === "static_corpus") {
      international.push(record);
    }
  }
  return { kr: kr.slice(0, 6), international: international.slice(0, 8) };
}

export function layeredRecords(query: string, records: EvidenceRecord[]): EvidenceRecord[] {
  const parts = partitionAnswerRecords(query, records);
  return [...parts.kr, ...parts.international];
}

/** Russian practice: КР МЗ РФ stay ahead of PubMed and international guidelines. */
export function orderKrFirst(records: EvidenceRecord[]): EvidenceRecord[] {
  const kr: EvidenceRecord[] = [];
  const rest: EvidenceRecord[] = [];
  for (const record of records) {
    if (isRussianKrRecord(record)) kr.push(record);
    else rest.push(record);
  }
  return [...kr, ...rest];
}

function line(record: EvidenceRecord, index: number): string {
  const quote = record.quote ? ` «${record.quote}»` : "";
  const section = record.section ? ` Раздел: ${record.section}.` : "";
  return `${index + 1}. ${record.title}${record.year ? ` (${record.year})` : ""}.${section}${quote}`;
}

export function layeredSummary(
  kr: EvidenceRecord[],
  international: EvidenceRecord[],
): string {
  const krBody = kr.length
    ? kr.map(line).join("\n")
    : "В каталоге КР Минздрава РФ нет документа, который совпадает с этим вопросом. Тактику из PubMed и международных источников в этот блок не переносим.";
  const intlBody = international.length
    ? international
        .map((record, index) => {
          const label = PROVIDER_LABEL[record.provider] ?? record.provider;
          return `${index + 1}. ${label}: ${record.title}${record.year ? ` (${record.year})` : ""}.${record.quote ? ` «${record.quote}»` : ""}`;
        })
        .join("\n")
    : "Cochrane, PubMed и международные гайдлайны по этой формулировке не вернули совпадений.";
  return `${KR_SECTION_HEADING}\n${krBody}\n\n${INTL_SECTION_HEADING}\n${intlBody}`;
}

export function strengthFromLayers(kr: EvidenceRecord[], international: EvidenceRecord[]): {
  strength: "high" | "moderate" | "low" | "insufficient";
  gradeLabel: string;
} {
  const hasReview = international.some(
    (record) =>
      record.provider === "cochrane" ||
      record.recordType === "systematic_review" ||
      record.recordType === "meta_analysis",
  );
  if (kr.length > 0 && hasReview) {
    return { strength: "high", gradeLabel: "КР МЗ РФ и международные обзоры" };
  }
  if (kr.length > 0) {
    return { strength: "moderate", gradeLabel: "Есть КР МЗ РФ по вопросу" };
  }
  if (international.length > 0) {
    return { strength: "low", gradeLabel: "КР РФ по вопросу не найдена, есть международные источники" };
  }
  return { strength: "insufficient", gradeLabel: "Недостаточно данных" };
}

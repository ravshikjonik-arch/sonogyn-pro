import { grlsRecordUrl, normalizeGrlsQuery, type GrlsIndex, type GrlsIndexItem } from "../grls-search";

export type GrlsEtlRow = {
  registrationNumber: string;
  tradeName: string;
  tradeNameNormalized: string;
  registeredOn: string;
  endsOn: string;
  registryUrl: string;
};

export type GrlsEtlIssue = {
  index: number;
  reason: "not-a-tuple" | "non-string" | "empty-registration" | "empty-trade-name";
};

export type GrlsEtlExtract = {
  seen: number;
  valid: number;
  invalid: number;
  issues: GrlsEtlIssue[];
  rows: Map<string, GrlsEtlRow>;
};

export type GrlsEtlDiff = {
  inserted: GrlsEtlRow[];
  updated: Array<{ before: GrlsEtlRow; after: GrlsEtlRow }>;
  unchanged: number;
};

const ISSUE_CAP = 20;

function isTuple(value: unknown): value is GrlsIndexItem {
  return Array.isArray(value) && value.length === 4 && value.every((part) => typeof part === "string");
}

export function extractGrlsRows(index: GrlsIndex): GrlsEtlExtract {
  const rows = new Map<string, GrlsEtlRow>();
  const issues: GrlsEtlIssue[] = [];
  let invalid = 0;
  let valid = 0;
  index.items.forEach((item, indexInFile) => {
    if (!Array.isArray(item) || item.length !== 4) {
      invalid += 1;
      if (issues.length < ISSUE_CAP) issues.push({ index: indexInFile, reason: "not-a-tuple" });
      return;
    }
    if (!isTuple(item)) {
      invalid += 1;
      if (issues.length < ISSUE_CAP) issues.push({ index: indexInFile, reason: "non-string" });
      return;
    }
    const registrationNumber = item[0].trim();
    const tradeName = item[1].trim().replace(/\s+/g, " ");
    if (!registrationNumber) {
      invalid += 1;
      if (issues.length < ISSUE_CAP) issues.push({ index: indexInFile, reason: "empty-registration" });
      return;
    }
    if (!tradeName) {
      invalid += 1;
      if (issues.length < ISSUE_CAP) issues.push({ index: indexInFile, reason: "empty-trade-name" });
      return;
    }
    valid += 1;
    rows.set(registrationNumber, {
      registrationNumber,
      tradeName,
      tradeNameNormalized: normalizeGrlsQuery(tradeName),
      registeredOn: item[2].trim(),
      endsOn: item[3].trim(),
      registryUrl: grlsRecordUrl(registrationNumber),
    });
  });
  return { seen: index.items.length, valid, invalid, issues, rows };
}

function sameRow(left: GrlsEtlRow, right: GrlsEtlRow): boolean {
  return (
    left.tradeName === right.tradeName &&
    left.tradeNameNormalized === right.tradeNameNormalized &&
    left.registeredOn === right.registeredOn &&
    left.endsOn === right.endsOn &&
    left.registryUrl === right.registryUrl
  );
}

/** Keyed by registration number. A second pass over the same map inserts nothing. */
export function diffGrlsRows(previous: ReadonlyMap<string, GrlsEtlRow>, next: ReadonlyMap<string, GrlsEtlRow>): GrlsEtlDiff {
  const inserted: GrlsEtlRow[] = [];
  const updated: Array<{ before: GrlsEtlRow; after: GrlsEtlRow }> = [];
  let unchanged = 0;
  for (const [key, row] of next) {
    const before = previous.get(key);
    if (!before) {
      inserted.push(row);
      continue;
    }
    if (sameRow(before, row)) {
      unchanged += 1;
      continue;
    }
    updated.push({ before, after: row });
  }
  return { inserted, updated, unchanged };
}

export type GrlsDryRun = {
  seen: number;
  valid: number;
  invalid: number;
  uniqueRegistrationNumbers: number;
  firstPass: { inserted: number; updated: number; unchanged: number };
  secondPass: { inserted: number; updated: number; unchanged: number };
  writesDatabase: false;
  source: string;
  sourceUrl: string;
  revision: number;
  createdAt: string;
};

export function dryRunGrls(index: GrlsIndex): GrlsDryRun {
  const extracted = extractGrlsRows(index);
  const first = diffGrlsRows(new Map(), extracted.rows);
  const second = diffGrlsRows(extracted.rows, extracted.rows);
  return {
    seen: extracted.seen,
    valid: extracted.valid,
    invalid: extracted.invalid,
    uniqueRegistrationNumbers: extracted.rows.size,
    firstPass: { inserted: first.inserted.length, updated: first.updated.length, unchanged: first.unchanged },
    secondPass: { inserted: second.inserted.length, updated: second.updated.length, unchanged: second.unchanged },
    writesDatabase: false,
    source: index.source,
    sourceUrl: index.sourceUrl,
    revision: index.revision,
    createdAt: index.createdAt,
  };
}

export function formatDryRun(report: GrlsDryRun): string {
  return [
    "GRLS extract dry-run",
    `  source: ${report.source}`,
    `  url: ${report.sourceUrl}`,
    `  revision: ${report.revision}`,
    `  createdAt: ${report.createdAt}`,
    `  seen: ${report.seen}`,
    `  valid: ${report.valid}`,
    `  invalid: ${report.invalid}`,
    `  unique registration numbers: ${report.uniqueRegistrationNumbers}`,
    `  empty database would insert: ${report.firstPass.inserted}`,
    `  second pass inserted: ${report.secondPass.inserted}`,
    `  second pass updated: ${report.secondPass.updated}`,
    `  second pass unchanged: ${report.secondPass.unchanged}`,
    "  database: not contacted",
  ].join("\n");
}

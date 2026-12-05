import { z } from "zod";

import { normalizeGrlsQuery } from "./grls-search";
import pilotFile from "./pilot-monographs.json";

const PilotMonographSchema = z.object({
  tradeName: z.string(),
  innAsWritten: z.string(),
  atcAsWritten: z.string(),
  reviewNote: z.string().nullable(),
  dosageForm: z.string(),
  dosage: z.string(),
  manufacturerAsWritten: z.string(),
  rxOtc: z.string(),
  indications: z.string(),
  dosageAndAdministration: z.string(),
  contraindications: z.string(),
  sideEffects: z.string(),
  interactions: z.string(),
  storage: z.string(),
  grlsUrl: z.string(),
  rlsUrl: z.string(),
  vidalUrl: z.string(),
});

const PilotFileSchema = z.object({
  sourceFile: z.string(),
  sheet: z.string(),
  importedAt: z.string(),
  disclaimer: z.string(),
  monographs: z.array(PilotMonographSchema).length(20),
});

export type PilotMonograph = z.infer<typeof PilotMonographSchema>;

const parsed = PilotFileSchema.parse(pilotFile);

export const PILOT_DISCLAIMER = parsed.disclaimer;
export const PILOT_MONOGRAPHS: readonly PilotMonograph[] = parsed.monographs;

export const PILOT_QUOTE_PREFIX = "В пилотной таблице, не в инструкции ГРЛС:";
export const PILOT_NO_PREGNANCY_FIELD = "В пилотной таблице отдельного поля о беременности нет.";

/** Chapter titles for the first letter of atcAsWritten. No other names. */
export const PILOT_ATC_CHAPTERS: Record<string, string> = {
  A: "Пищеварительный тракт и обмен веществ",
  C: "Сердечно-сосудистая система",
  D: "Дерматологические препараты",
  J: "Противомикробные препараты системного действия",
  L: "Противоопухолевые препараты и иммуномодуляторы",
  M: "Костно-мышечная система",
  N: "Нервная система",
  R: "Дыхательная система",
};

const CHAPTER_ORDER = ["A", "C", "D", "J", "L", "M", "N", "R"] as const;

export function pilotAtcChapter(atc: string): string | null {
  const letter = atc.trim().charAt(0).toUpperCase();
  return PILOT_ATC_CHAPTERS[letter] ?? null;
}

export function pilotMonographsByChapter(): Array<{ letter: string; title: string; rows: PilotMonograph[] }> {
  return CHAPTER_ORDER.map((letter) => ({
    letter,
    title: PILOT_ATC_CHAPTERS[letter],
    rows: PILOT_MONOGRAPHS.filter((row) => row.atcAsWritten.toUpperCase().startsWith(letter)),
  })).filter((group) => group.rows.length > 0);
}

export function isAnaferonMonograph(row: PilotMonograph): boolean {
  return normalizeGrlsQuery(row.tradeName).includes("анаферон");
}

function pilotTokens(value: string): string[] {
  return normalizeGrlsQuery(value)
    .split(/[^\p{L}\p{N}-]+/u)
    .map((token) => token.replace(/^-+|-+$/g, ""))
    .filter((token) => token.length >= 3);
}

function tokenMatch(queryToken: string, nameToken: string): boolean {
  if (queryToken === nameToken) return true;
  if (queryToken.length < 5 || nameToken.length < 5) return false;
  return queryToken.startsWith(nameToken) || nameToken.startsWith(queryToken);
}

/** Trade-name token or INN. Case, ё/е and ® do not change the match. */
export function searchPilotMonographs(query: string): PilotMonograph[] {
  const tokens = pilotTokens(query);
  if (tokens.length === 0) return [];
  return PILOT_MONOGRAPHS.filter((row) => {
    const nameTokens = [...pilotTokens(row.tradeName), ...pilotTokens(row.innAsWritten)];
    return tokens.some((queryToken) => nameTokens.some((nameToken) => tokenMatch(queryToken, nameToken)));
  });
}

export function uniquePilotMonograph(query: string): PilotMonograph | null {
  const hits = searchPilotMonographs(query);
  return hits.length === 1 ? hits[0] : null;
}

/**
 * An explicit trade name that is not in the table does not fall through to another drug.
 * A selected certificate opens the table only when the doctor did not type a different name.
 */
export function resolvePilotMonograph(input: {
  tradeName?: string;
  question: string;
  hitTradeName?: string;
}): PilotMonograph | null {
  const named = input.tradeName?.trim() ?? "";
  if (named) return uniquePilotMonograph(named);
  const fromQuestion = uniquePilotMonograph(input.question);
  if (fromQuestion) return fromQuestion;
  const fromHit = input.hitTradeName?.trim() ?? "";
  if (!fromHit) return null;
  return uniquePilotMonograph(fromHit);
}

export function pregnancySentences(text: string): string[] {
  const parts = text
    .split(/(?<=[.!?])\s+/u)
    .map((part) => part.trim())
    .filter(Boolean);
  const hits = parts.filter((part) => /беремен/iu.test(part));
  if (hits.length > 0) return hits;
  return /беремен/iu.test(text) ? [text.trim()] : [];
}

import type { LexiconEntry, UltrasoundLexicon } from "./schema.js";

type LexTerm = {
  term: string;
  group?: string;
  defines: string;
  conclusion?: string;
};

type LexChain = {
  description: string;
  category: string;
  risk?: string;
  management: string;
};

type LexSystem = {
  key: string;
  system: string;
  organization: string;
  document: string;
  year: number;
  organ: string;
  nosology: string;
  terms: LexTerm[];
  chains?: LexChain[];
};

export type UltrasoundLexiconV13 = {
  id: string;
  version: string;
  organization: string;
  document: string;
  year: number;
  status: string;
  disclaimer: string;
  common: LexTerm[];
  systems: LexSystem[];
};

function padDefinition(text: string, fallback: string): string {
  const trimmed = text.trim();
  if (trimmed.length >= 10) return trimmed.slice(0, 1200);
  const merged = `${trimmed}. ${fallback}`.trim();
  return merged.length >= 10 ? merged.slice(0, 1200) : `${merged} Справочно.`.slice(0, 1200);
}

export function isUltrasoundLexiconV13(raw: unknown): raw is UltrasoundLexiconV13 {
  return (
    typeof raw === "object" &&
    raw !== null &&
    "systems" in raw &&
    Array.isArray((raw as UltrasoundLexiconV13).systems) &&
    !("entries" in raw)
  );
}

/** v1.3 (systems/terms/chains) → canonical v1.1 entries[] для шины и API. */
export function normalizeV13Lexicon(data: UltrasoundLexiconV13): UltrasoundLexicon {
  const entries: LexiconEntry[] = [];

  data.common.forEach((t, i) => {
    entries.push({
      id: `lexicon-common-t${String(i + 1).padStart(2, "0")}`,
      system: "common",
      group: t.group,
      termRu: t.term,
      definition: padDefinition(t.defines, data.disclaimer),
      nosology: ["other"],
      citation: {
        organization: data.organization,
        document: data.document,
        year: data.year,
        status: data.status,
      },
    });
  });

  for (const s of data.systems) {
    s.terms.forEach((t, i) => {
      const definition = padDefinition(
        [t.defines, t.conclusion ? `Заключение: ${t.conclusion}` : ""].filter(Boolean).join(" "),
        `${s.system}. ${data.disclaimer}`,
      );
      entries.push({
        id: `lexicon-${s.key}-t${String(i + 1).padStart(2, "0")}`,
        system: s.key,
        group: t.group ?? s.organ,
        termRu: t.term,
        definition,
        nosology: [s.nosology],
        citation: {
          organization: s.organization,
          document: s.document,
          year: s.year,
          status: `${data.status}; ${s.document}`,
        },
      });
    });

    (s.chains ?? []).forEach((c, i) => {
      const risk = c.risk ? ` (${c.risk})` : "";
      entries.push({
        id: `lexicon-${s.key}-c${String(i + 1).padStart(2, "0")}`,
        system: s.key,
        group: "описание → заключение",
        termRu: c.description.slice(0, 200),
        definition: `Описание: ${c.description} → Заключение: ${c.category}${risk}. Тактика: ${c.management}. ${data.disclaimer}`.slice(
          0,
          1200,
        ),
        nosology: [s.nosology],
        citation: {
          organization: s.organization,
          document: s.document,
          year: s.year,
          status: `${data.status}; ${s.document}`,
        },
      });
    });
  }

  return {
    version: data.version,
    disclaimer: data.disclaimer,
    systems: data.systems.map((s) => s.key),
    entries,
  };
}
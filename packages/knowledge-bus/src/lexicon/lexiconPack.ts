/**
 * Единый лексикон УЗИ → knowledge-паки для Clinical Brain (не публичные страницы).
 */
import { readFileSync } from "node:fs";

import type { KnowledgePack } from "../types.js";
import bundledLexicon from "./ultrasound-lexicon.json" with { type: "json" };
import { LexiconEntrySchema, UltrasoundLexiconSchema, type LexiconEntry, type UltrasoundLexicon } from "./schema.js";
import { isUltrasoundLexiconV13, normalizeV13Lexicon } from "./v13-normalize.js";

export function defaultLexiconPath(): string | null {
  const env = process.env.ULTRASOUND_LEXICON_PATH?.trim();
  return env || null;
}

export function loadUltrasoundLexicon(filePath?: string | null): UltrasoundLexicon {
  const override = filePath ?? defaultLexiconPath();
  const raw = override
    ? (JSON.parse(readFileSync(override, "utf-8")) as unknown)
    : (bundledLexicon as unknown);
  const normalized = isUltrasoundLexiconV13(raw) ? normalizeV13Lexicon(raw) : raw;
  return UltrasoundLexiconSchema.parse(normalized);
}

export function lexiconEntryToChunk(entry: LexiconEntry) {
  const flags = [...(entry.flags ?? [])];
  if (entry.undesirable) flags.push("UNDESIRABLE_PHRASE");
  return {
    id: entry.id,
    nosology: entry.nosology,
    topic: entry.termRu,
    text: `${entry.termRu}. ${entry.definition}`,
    citation: entry.citation,
    tool: entry.tool,
    flags: flags.length ? flags : undefined,
  };
}

/** Один пак на систему (iota, musa, …) для точной фильтрации. */
export function lexiconPacksBySystem(lexicon: UltrasoundLexicon): KnowledgePack[] {
  const bySystem = new Map<string, LexiconEntry[]>();
  for (const e of lexicon.entries) {
    const list = bySystem.get(e.system) ?? [];
    list.push(e);
    bySystem.set(e.system, list);
  }
  return [...bySystem.entries()].map(([system, entries]) => ({
    id: `lexicon-${system}`,
    nosology: entries[0]?.nosology[0] ?? "other",
    description: `Лексикон УЗИ: ${system} (v${lexicon.version})`,
    chunks: entries.map(lexiconEntryToChunk),
  }));
}

export function lexiconKnowledgePacks(filePath?: string | null): KnowledgePack[] {
  const lexicon = loadUltrasoundLexicon(filePath);
  return lexiconPacksBySystem(lexicon);
}

/** Валидация одной записи (ingest / CI). */
export function parseLexiconEntry(raw: unknown): LexiconEntry {
  return LexiconEntrySchema.parse(raw);
}
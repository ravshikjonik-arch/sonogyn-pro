/**
 * Единый лексикон УЗИ → knowledge-паки для Clinical Brain (не публичные страницы).
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { KnowledgePack } from "../types.js";
import { LexiconEntrySchema, UltrasoundLexiconSchema, type LexiconEntry, type UltrasoundLexicon } from "./schema.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_JSON = path.join(__dirname, "ultrasound-lexicon.json");

export function defaultLexiconPath(): string {
  return process.env.ULTRASOUND_LEXICON_PATH?.trim() || DEFAULT_JSON;
}

export function loadUltrasoundLexicon(filePath = defaultLexiconPath()): UltrasoundLexicon {
  const raw = JSON.parse(readFileSync(filePath, "utf-8")) as unknown;
  return UltrasoundLexiconSchema.parse(raw);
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

export function lexiconKnowledgePacks(filePath?: string): KnowledgePack[] {
  const lexicon = loadUltrasoundLexicon(filePath);
  return lexiconPacksBySystem(lexicon);
}

/** Валидация одной записи (ingest / CI). */
export function parseLexiconEntry(raw: unknown): LexiconEntry {
  return LexiconEntrySchema.parse(raw);
}
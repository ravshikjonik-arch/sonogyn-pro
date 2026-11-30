import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { lexiconKnowledgePacks, loadUltrasoundLexicon } from "./lexiconPack.js";
import { KnowledgeBus } from "../bus.js";

describe("ultrasound lexicon → knowledge packs", () => {
  it("loads v1.3 JSON with ≥11 systems and ≥150 entries", () => {
    const lex = loadUltrasoundLexicon();
    assert.equal(lex.version, "1.3.0");
    assert.ok(lex.entries.length >= 150, `entries: ${lex.entries.length}`);
    assert.ok(lex.systems.length >= 11);
  });

  it("search hits MUSA / IOTA terms", () => {
    const bus = new KnowledgeBus();
    for (const pack of lexiconKnowledgePacks()) bus.registerPack(pack);
    const musa = bus.search("зона соединения JZ нерегулярная", { nosology: "uterus", topK: 3 });
    const iota = bus.search("однокамерное color score", { nosology: "adnexa", topK: 3 });
    assert.ok(musa.length >= 1 || iota.length >= 1);
    const hit = musa[0] ?? iota[0];
    assert.ok(hit.chunk.citation.organization);
    assert.ok(hit.chunk.text.includes("."));
  });
});
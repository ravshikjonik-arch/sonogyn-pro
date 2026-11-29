import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { createClinicalKnowledgeBus } from "./clinicalBus.js";

describe("createClinicalKnowledgeBus", () => {
  it("registers builtin packs + FMF", () => {
    const bus = createClinicalKnowledgeBus([
      {
        id: "fmf-nt-1",
        topic: "NT порог",
        fact: "NT порог 3.5 мм скрининг",
        nosology: ["obstetrics"],
        organization: "FMF",
        document: "NT",
        year: 2024,
        status: "guideline",
      },
    ]);
    const hits = bus.search("NT 3.5 порог", { nosology: "obstetrics", topK: 2 });
    assert.ok(hits.length >= 1);
    assert.equal(hits[0]?.chunk.citation.organization, "FMF");
  });
});
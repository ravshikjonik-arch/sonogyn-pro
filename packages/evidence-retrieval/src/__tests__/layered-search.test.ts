import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { isLayeredCorpusMode, RF_EVIDENCE_LAYER_PROVIDERS, INTL_EVIDENCE_LAYER_PROVIDERS } from "../corpus-mode";
import { rankEvidenceRecords } from "../ranker";
import type { EvidenceRecord } from "../types";

describe("layered RF corpus", () => {
  it("treats only mode all as layered", () => {
    assert.equal(isLayeredCorpusMode("all"), true);
    assert.equal(isLayeredCorpusMode("rf_kr"), false);
  });

  it("RF and intl provider lists are disjoint from overlap check", () => {
    const rf = new Set(RF_EVIDENCE_LAYER_PROVIDERS);
    for (const p of INTL_EVIDENCE_LAYER_PROVIDERS) {
      assert.equal(rf.has(p), false, `overlap ${p}`);
    }
  });

  it("prioritizeRfLayer ranks KR above PubMed at equal raw score", () => {
    const base: Omit<EvidenceRecord, "id" | "provider" | "title"> = {
      sourceId: "x",
      recordType: "guideline",
      url: "https://example.com",
      retrievedAt: new Date().toISOString(),
      relevanceScore: 0.7,
    };
    const kr: EvidenceRecord = {
      ...base,
      id: "kr",
      provider: "kr_mz_rf",
      title: "КР тест",
    };
    const pub: EvidenceRecord = {
      ...base,
      id: "pm",
      provider: "pubmed",
      title: "PubMed тест",
      recordType: "review",
    };
    const ranked = rankEvidenceRecords([pub, kr], { prioritizeRfLayer: true });
    assert.equal(ranked[0]?.provider, "kr_mz_rf");
  });
});
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CASCADE_KR_FIRST_STAGES,
  mergeCascadeStageRecords,
  shouldUseCascadeKrFirst,
} from "../cascade";
import { searchEvidenceCascade, searchEvidenceUnified } from "../orchestrator";
import { createMemoryCacheStore } from "../infra/cache";
import type { EvidenceRecord, RetrievalConfig } from "../types";

function rec(
  provider: EvidenceRecord["provider"],
  title: string,
  score: number,
  recordType: EvidenceRecord["recordType"] = "other",
): EvidenceRecord {
  return {
    id: `${provider}:${title}`,
    provider,
    sourceId: title,
    recordType,
    title,
    url: "https://example.com",
    year: 2024,
    retrievedAt: new Date().toISOString(),
    relevanceScore: score,
  };
}

describe("cascade_kr_first", () => {
  it("defines three stages with KR before PubMed before vault", () => {
    assert.equal(CASCADE_KR_FIRST_STAGES[0]?.id, "guidelines");
    assert.ok(CASCADE_KR_FIRST_STAGES[0]?.providers.includes("kr_mz_rf"));
    assert.ok(CASCADE_KR_FIRST_STAGES[1]?.providers.includes("pubmed"));
    assert.ok(CASCADE_KR_FIRST_STAGES[2]?.providers.includes("medical_vault"));
  });

  it("shouldUseCascadeKrFirst defaults on for unrestricted search", () => {
    assert.equal(shouldUseCascadeKrFirst({}), true);
    assert.equal(shouldUseCascadeKrFirst({ corpusMode: "all" }), true);
    assert.equal(shouldUseCascadeKrFirst({ retrievalStrategy: "cascade_kr_first" }), true);
    assert.equal(shouldUseCascadeKrFirst({ retrievalStrategy: "parallel" }), false);
    assert.equal(shouldUseCascadeKrFirst({ corpusMode: "rf_kr" }), false);
    assert.equal(shouldUseCascadeKrFirst({ providers: ["pubmed"] }), false);
  });

  it("merge keeps KR ahead of high-scoring PubMed and vault", () => {
    const merged = mergeCascadeStageRecords(
      [
        [rec("kr_mz_rf", "КР миома", 0.55, "guideline")],
        [rec("pubmed", "RCT fibroids", 0.99, "rct")],
        [rec("medical_vault", "Vault chunk", 0.95, "other")],
      ],
      { limit: 10, preferHighEvidence: true },
    );
    assert.equal(merged[0]?.provider, "kr_mz_rf");
    assert.ok(merged.some((r) => r.provider === "pubmed"));
    assert.ok(merged.some((r) => r.provider === "medical_vault"));
  });

  it("merge always includes international even when guidelines exist", () => {
    const guidelines = Array.from({ length: 8 }, (_, i) =>
      rec("kr_mz_rf", `KR ${i}`, 0.9, "guideline"),
    );
    const research = Array.from({ length: 8 }, (_, i) =>
      rec("pubmed", `Paper ${i}`, 0.5, "rct"),
    );
    const merged = mergeCascadeStageRecords([guidelines, research, []], {
      limit: 10,
      preferHighEvidence: true,
    });
    assert.ok(merged.some((r) => r.provider === "kr_mz_rf"));
    assert.ok(merged.some((r) => r.provider === "pubmed"), "international must remain visible");
  });

  it("searchEvidenceCascade never throws when a stage adapter fails hard", async () => {
    const config: RetrievalConfig = {
      enabledProviders: ["kr_mz_rf", "pubmed", "static_corpus"],
      medicalVaultSearch: async () => {
        throw new Error("vault down");
      },
      adapterTimeoutMs: 2000,
    };
    const result = await searchEvidenceCascade(
      { query: "O-RADS 3 наблюдение", limit: 10, preferHighEvidence: true },
      { config, cache: createMemoryCacheStore(), enrichCrossref: false },
    );
    assert.equal(result.retrievalStrategy, "cascade_kr_first");
    assert.equal(result.cascadeStages?.length, 3);
    // Must return a structured result even if some adapters error/timeout.
    assert.ok(Array.isArray(result.records));
    assert.ok(Array.isArray(result.providers));
  });

  it("searchEvidenceUnified uses cascade by default and parallel for rf_kr", async () => {
    const cache = createMemoryCacheStore();
    const all = await searchEvidenceUnified(
      { query: "миома матки", limit: 8 },
      { cache, enrichCrossref: false, config: { adapterTimeoutMs: 3000 } },
    );
    assert.equal(all.retrievalStrategy, "cascade_kr_first");

    const rf = await searchEvidenceUnified(
      { query: "миома матки", limit: 8, corpusMode: "rf_kr" },
      { cache, enrichCrossref: false, config: { adapterTimeoutMs: 3000 } },
    );
    assert.equal(rf.retrievalStrategy, "parallel");
  });
});

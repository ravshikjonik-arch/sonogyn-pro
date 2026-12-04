import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { KR_SECTION_HEADING, INTL_SECTION_HEADING, layeredSummary, orderKrFirst, partitionAnswerRecords } from "../answer-layers";
import type { EvidenceRecord } from "../types";

function record(partial: Pick<EvidenceRecord, "id" | "provider" | "title"> & Partial<EvidenceRecord>): EvidenceRecord {
  return {
    sourceId: partial.id,
    recordType: "guideline",
    url: "https://example.com",
    retrievedAt: new Date().toISOString(),
    relevanceScore: 0.5,
    ...partial,
  };
}

describe("answer layers", () => {
  it("puts the Russian guideline first and the Cochrane or PubMed record below", () => {
    const parts = partitionAnswerRecords("Кровотечение в менопаузе", [
      record({ id: "nose", provider: "kr_mz_rf", title: "Носовое кровотечение" }),
      record({ id: "pm", provider: "pubmed", title: "Postmenopausal bleeding: systematic review", recordType: "systematic_review" }),
      record({ id: "kr", provider: "kr_mz_rf", title: "Менопауза и климактерическое состояние", quote: "Постменопаузальное кровотечение требует оценки эндометрия." }),
      record({ id: "cochrane", provider: "cochrane", title: "Cochrane review of postmenopausal bleeding", recordType: "systematic_review" }),
    ]);
    assert.deepEqual(parts.kr.map((item) => item.id), ["kr"]);
    assert.deepEqual(parts.international.map((item) => item.id), ["pm", "cochrane"]);
    const summary = layeredSummary(parts.kr, parts.international);
    assert.ok(summary.startsWith(KR_SECTION_HEADING));
    assert.ok(summary.indexOf(KR_SECTION_HEADING) < summary.indexOf(INTL_SECTION_HEADING));
    assert.equal(summary.includes("Носовое кровотечение"), false);
  });

  it("keeps a Russian guideline ahead of PubMed when both match", () => {
    const ordered = orderKrFirst([
      record({ id: "pm", provider: "pubmed", title: "Postmenopausal bleeding review", recordType: "review" }),
      record({ id: "kr", provider: "kr_mz_rf", title: "Менопауза и климактерическое состояние" }),
    ]);
    assert.deepEqual(ordered.map((item) => item.id), ["kr", "pm"]);
  });
});

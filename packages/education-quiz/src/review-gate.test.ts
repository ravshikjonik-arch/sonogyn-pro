import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { decideReview, importReviewStatus } from "./review-gate";

describe("decideReview", () => {
  it("не утверждает черновик без источника", () => {
    const result = decideReview({ nextStatus: "approved", sourceId: "", sourceStatus: null });
    assert.equal(result.ok, false);
  });

  it("не утверждает материал, пока источник сам черновик", () => {
    const result = decideReview({
      nextStatus: "approved",
      sourceId: "sonogyn-academy-draft",
      sourceStatus: "draft",
    });
    assert.equal(result.ok, false);
  });

  it("утверждает, когда источник уже approved", () => {
    const result = decideReview({
      nextStatus: "approved",
      sourceId: "rcog-gtg-31",
      sourceStatus: "approved",
    });
    assert.equal(result.ok, true);
  });
});

describe("importReviewStatus", () => {
  it("банк с датой проверки и sourceId у каждого вопроса можно пометить approved", () => {
    assert.equal(
      importReviewStatus({
        lastReviewed: "2026-11-06",
        sources: [{ id: "rcog-gtg-31" }],
        questions: [{ sourceId: "rcog-gtg-31" }],
      }),
      "approved",
    );
  });

  it("банк Hofer без sourceId остаётся draft", () => {
    assert.equal(
      importReviewStatus({
        lastReviewed: "",
        sources: [],
        questions: [{ id: "1" } as { sourceId?: string }],
      }),
      "draft",
    );
  });
});

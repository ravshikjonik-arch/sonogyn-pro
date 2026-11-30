import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { preferOfflineEngines, shouldUseServerBrain } from "./brain-routing";

describe("brain-routing", () => {
  it("preferOfflineEngines for numeric CRL", () => {
    assert.equal(preferOfflineEngines("КТР 63"), true);
    assert.equal(preferOfflineEngines("фетометрия BPR"), false);
  });

  it("shouldUseServerBrain when books loaded", () => {
    assert.equal(
      shouldUseServerBrain({
        evidenceMode: false,
        llmMode: false,
        privateBooksLoaded: 2,
        lexiconChunks: 173,
        text: "фетометрия",
      }),
      true,
    );
    assert.equal(
      shouldUseServerBrain({
        evidenceMode: false,
        llmMode: false,
        privateBooksLoaded: 0,
        lexiconChunks: 173,
        text: "MUSA зона соединения",
      }),
      true,
    );
    assert.equal(
      shouldUseServerBrain({
        evidenceMode: false,
        llmMode: false,
        privateBooksLoaded: 0,
        lexiconChunks: 0,
        text: "КТР 63",
      }),
      false,
    );
  });
});
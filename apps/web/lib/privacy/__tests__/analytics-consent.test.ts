import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { marketingScriptsAllowed } from "../analytics-consent";

describe("marketingScriptsAllowed", () => {
  it("loads Metrica, GA and Firebase only after an explicit grant", () => {
    assert.equal(marketingScriptsAllowed("granted"), true);
  });

  it("keeps «Только необходимые» from injecting marketing scripts", () => {
    assert.equal(marketingScriptsAllowed("denied"), false);
    assert.equal(marketingScriptsAllowed(null), false);
  });
});
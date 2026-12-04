import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { grlsStatus, searchGrls, type GrlsIndex } from "./grls-search";

const index = JSON.parse(readFileSync(new URL("./grls-index.json", import.meta.url), "utf8")) as GrlsIndex;
const today = "2026-12-04";

describe("GRLS open extract", () => {
  it("keeps the official extract and finds a trade name ahead of longer names", () => {
    assert.equal(index.count, index.items.length);
    assert.ok(index.count > 30000);
    const hits = searchGrls(index, "парацетамол", { today, limit: 5 });
    assert.equal(normalize(hits[0]?.tradeName), "парацетамол");
    assert.equal(hits[0]?.status, "active");
  });

  it("marks an ended certificate as expired and ignores a bare ЛП prefix", () => {
    const expired = searchGrls(index, "ЛП-001330", { today });
    assert.equal(expired[0]?.tradeName, "Диклофенак");
    assert.equal(expired[0]?.status, "expired");
    assert.equal(searchGrls(index, "лп", { today }).length, 0);
    assert.equal(searchGrls(index, "а", { today }).length, 0);
  });

  it("does not treat a dash as an open-ended certificate", () => {
    assert.equal(grlsStatus("-", today).status, "unspecified");
    assert.equal(grlsStatus("22.03.2028", today).status, "active");
    assert.equal(grlsStatus("28.09.2026", today).status, "expired");
  });
});

function normalize(value: string | undefined): string {
  return (value ?? "").toLowerCase().replace(/ё/g, "е");
}

import assert from "node:assert/strict";
import test from "node:test";

import { cdssOradsCategoryBandLabel, CDSS_SHORT_DISCLAIMER, oradsProtocolSentence } from "./cdss-disclaimer";

test("CDSS disclaimer is non-empty", () => {
  assert.match(CDSS_SHORT_DISCLAIMER, /диагноз/i);
});

test("protocol sentence uses the given risk and stays a reference", () => {
  const text = oradsProtocolSentence(2, "< 1%");
  assert.match(text, /O-RADS 2/);
  assert.match(text, /< 1%/);
  assert.match(text, /Не является диагнозом/);
  assert.equal(text.includes("правого"), false);
  const withoutRisk = oradsProtocolSentence(0, "N/A");
  assert.equal(withoutRisk.includes("N/A"), false);
});

test("category band labels cover 0-5", () => {
  for (let c = 0; c <= 5; c += 1) {
    assert.ok(cdssOradsCategoryBandLabel(c).length > 10);
  }
});

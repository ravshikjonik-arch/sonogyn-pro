import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  assessCrlDating,
  bmusGaFromCrlMm,
  describeCrlDating,
  intergrowthGaFromCrlMm,
} from "./crlDating";
import { datingFromCrlAndUsDate } from "./pregnancyDating";

describe("INTERGROWTH-21st CRL dating", () => {
  it("matches published table 3 at the range edges and screening points", () => {
    assert.equal(intergrowthGaFromCrlMm(14), null);
    assert.equal(intergrowthGaFromCrlMm(15)?.roundedDays, 59);
    assert.equal(intergrowthGaFromCrlMm(20)?.roundedDays, 62);
    assert.equal(intergrowthGaFromCrlMm(30)?.roundedDays, 69);
    assert.equal(intergrowthGaFromCrlMm(45)?.roundedDays, 78);
    assert.equal(intergrowthGaFromCrlMm(60)?.roundedDays, 87);
    assert.equal(intergrowthGaFromCrlMm(63)?.roundedDays, 88);
    assert.equal(intergrowthGaFromCrlMm(70)?.roundedDays, 92);
    assert.equal(intergrowthGaFromCrlMm(78)?.roundedDays, 97);
    assert.equal(intergrowthGaFromCrlMm(79)?.roundedDays, 97);
    assert.equal(intergrowthGaFromCrlMm(84)?.roundedDays, 100);
    assert.equal(intergrowthGaFromCrlMm(95)?.roundedDays, 105);
    assert.equal(intergrowthGaFromCrlMm(96), null);
  });

  it("keeps the published SD equation", () => {
    const at15 = intergrowthGaFromCrlMm(15);
    assert.ok(at15);
    assert.ok(Math.abs(at15.sdDays - (2.39102 + 0.0193474 * 15)) < 1e-9);
  });
});

describe("BMUS/FMF comparison, not the due date", () => {
  it("matches the 2009 table at 15, 45 and 84 mm and stops outside 5–84", () => {
    assert.equal(bmusGaFromCrlMm(4), null);
    assert.equal(bmusGaFromCrlMm(15)?.roundedDays, 55);
    assert.equal(bmusGaFromCrlMm(45)?.roundedDays, 79);
    assert.equal(bmusGaFromCrlMm(84)?.roundedDays, 99);
    assert.equal(bmusGaFromCrlMm(85), null);
  });
});

describe("dating uses INTERGROWTH only", () => {
  it("CRL 63 mm is 88 days, not the Medvedev 91", () => {
    const us = new Date(2020, 5, 26);
    const d = datingFromCrlAndUsDate(us, 63, us);
    assert.ok(d);
    assert.equal(d.gaAtStudyDays, 88);
    assert.equal(d.crlDating.medvedevRoundedDays, 91);
    assert.equal(d.crlDating.bmus?.roundedDays, 89);
  });

  it("does not date below 15 mm and does not fall through the Medvedev edge", () => {
    const us = new Date(2020, 5, 26);
    assert.equal(datingFromCrlAndUsDate(us, 10, us), null);
    assert.equal(datingFromCrlAndUsDate(us, 79, us)?.gaAtStudyDays, 97);
    assert.equal(assessCrlDating(79)?.medvedevRoundedDays, null);
    assert.equal(assessCrlDating(78)?.medvedevRoundedDays, 99);
  });

  it("says the comparison columns are not the due date", () => {
    const text = describeCrlDating(assessCrlDating(63)!).join("\n");
    assert.match(text, /INTERGROWTH-21st/);
    assert.match(text, /Для ПДР не используется/);
    assert.match(text, /Не основной срок/);
    assert.match(text, /не диагноз/);
  });
});

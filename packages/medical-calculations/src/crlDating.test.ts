import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  assessCrlDating,
  bmusGaFromCrlMm,
  describeCrlDating,
  hadlockGaFromCrlMm,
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

describe("Hadlock 1992 matches the Voluson S10 readings", () => {
  it("15, 45, 84 and 95 mm and stops outside 2–120 mm", () => {
    assert.equal(hadlockGaFromCrlMm(1), null);
    assert.equal(hadlockGaFromCrlMm(15)?.roundedDays, 55);
    assert.equal(hadlockGaFromCrlMm(45)?.roundedDays, 79);
    assert.equal(hadlockGaFromCrlMm(84)?.roundedDays, 100);
    assert.equal(hadlockGaFromCrlMm(95)?.roundedDays, 107);
    assert.equal(hadlockGaFromCrlMm(121), null);
  });
});

describe("the doctor chooses which model sets the due date", () => {
  it("defaults to Hadlock, and INTERGROWTH stays available", () => {
    const us = new Date(2020, 5, 26);
    assert.equal(datingFromCrlAndUsDate(us, 15, us)?.gaAtStudyDays, 55);
    assert.equal(datingFromCrlAndUsDate(us, 45, us)?.gaAtStudyDays, 79);
    assert.equal(datingFromCrlAndUsDate(us, 84, us)?.gaAtStudyDays, 100);
    assert.equal(datingFromCrlAndUsDate(us, 95, us)?.gaAtStudyDays, 107);
    assert.equal(datingFromCrlAndUsDate(us, 63, us, "intergrowth")?.gaAtStudyDays, 88);
    assert.equal(datingFromCrlAndUsDate(us, 15, us, "bmus")?.gaAtStudyDays, 55);
  });

  it("does not use INTERGROWTH below 15 mm and does not fall through the Medvedev edge", () => {
    const us = new Date(2020, 5, 26);
    assert.equal(datingFromCrlAndUsDate(us, 10, us, "intergrowth"), null);
    assert.ok(datingFromCrlAndUsDate(us, 10, us, "hadlock1992"));
    assert.equal(datingFromCrlAndUsDate(us, 79, us, "intergrowth")?.gaAtStudyDays, 97);
    assert.equal(assessCrlDating(79)?.medvedevRoundedDays, null);
    assert.equal(assessCrlDating(78)?.medvedevRoundedDays, 99);
  });

  it("labels the unselected models as checks, not the due date", () => {
    const text = describeCrlDating(assessCrlDating(15)!, "hadlock1992").join("\n");
    assert.match(text, /Выбранный срок: Hadlock 1992, 7 нед\. 6 дн\./);
    assert.match(text, /Сверка INTERGROWTH-21st: 8 нед\. 3 дн\./);
    assert.match(text, /Для ПДР не используется/);
    assert.match(text, /не диагноз/);
  });
});

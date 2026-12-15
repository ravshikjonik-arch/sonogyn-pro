import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { hadlockGaFromCrlMm } from "./crlDating";
import {
  datingFromCrlAndUsDate,
  datingFromGaAtStudy,
  datingFromMsdAndUsDate,
  formatGaTodayLabel,
  lmpEstimateFromGaAtStudy,
} from "./pregnancyDating";

describe("pregnancyDating from study", () => {
  it("CRL 45.5 mm uses the selected Hadlock days, and ПДР is 280 days after that LMP", () => {
    const us = new Date(2020, 5, 26);
    const d = datingFromCrlAndUsDate(us, 45.5, us)!;
    assert.equal(d.gaAtStudyDays, hadlockGaFromCrlMm(45.5)?.roundedDays);
    assert.equal(d.crlModel, "hadlock1992");
    const lmp = new Date(us);
    lmp.setDate(lmp.getDate() - d.gaAtStudyDays);
    assert.equal(d.lmpEstimate.getFullYear(), lmp.getFullYear());
    assert.equal(d.lmpEstimate.getMonth(), lmp.getMonth());
    assert.equal(d.lmpEstimate.getDate(), lmp.getDate());
    const edd = new Date(d.lmpEstimate);
    edd.setDate(edd.getDate() + 280);
    assert.equal(d.edd.getFullYear(), edd.getFullYear());
    assert.equal(d.edd.getMonth(), edd.getMonth());
    assert.equal(d.edd.getDate(), edd.getDate());
  });

  it("MSD 10 mm on 2020-06-26 → gaP50 5+6 (41 d)", () => {
    const us = new Date(2020, 5, 26);
    const d = datingFromMsdAndUsDate(us, 10, us)!;
    assert.equal(d.gaAtStudyDays, 41);
    assert.equal(d.msdMm, 10);
  });

  it("does not show 300+ weeks when ПДР long passed", () => {
    const us = new Date(2020, 5, 26);
    const ref = new Date(2026, 5, 20);
    const d = datingFromCrlAndUsDate(us, 45.5, ref)!;
    assert.equal(d.status, "completed");
    const label = formatGaTodayLabel(d);
    assert.match(label.line, /ПДР прошла/);
    assert.ok(d.gaAtReferenceDays < 100);
  });

  it("ПМП = дата УЗИ − срок на исследование", () => {
    const us = new Date(2025, 3, 15);
    const lmp = lmpEstimateFromGaAtStudy(us, 84);
    assert.equal(lmp.getFullYear(), 2025);
    assert.equal(lmp.getMonth(), 0);
    assert.equal(lmp.getDate(), 21);
  });

  it("ongoing pregnancy extrapolates GA to today", () => {
    const us = new Date(2026, 5, 1);
    const ref = new Date(2026, 5, 20);
    const d = datingFromGaAtStudy(us, 70, ref);
    assert.equal(d.status, "ongoing");
    assert.equal(d.gaAtReferenceDays, 70 + 19);
  });
});

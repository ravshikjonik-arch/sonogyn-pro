import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { efwHadlock4, efwShepard, efwWarsof, estimateFetalWeight, estimateFetalWeightAll } from "./estimatedFetalWeight";

describe("estimatedFetalWeight", () => {
  it("Hadlock4 совпадает с формулой LOINC 11732-5 и даёт 2396 г на контрольном примере", () => {
    const bpd = 9;
    const hc = 32;
    const ac = 30;
    const fl = 6.5;
    const log10 =
      1.3596 -
      0.00386 * ac * fl +
      0.0064 * hc +
      0.00061 * bpd * ac +
      0.174 * fl +
      0.0424 * ac;
    const r = efwHadlock4({ bpdMm: 90, hcMm: 320, acMm: 300, flMm: 65 });
    assert.equal(r!.grams, Math.round(10 ** log10));
    assert.equal(r!.grams, 2396);
    assert.equal(r!.formula, "hadlock4_bpd_hc_ac_fl");
  });

  it("один БПР не подставляет Shepard и Warsof", () => {
    assert.equal(estimateFetalWeight({ bpdMm: 90 }), null);
    const shepard = efwShepard(90);
    const warsof = efwWarsof(90);
    assert.ok(shepard && warsof);
    assert.ok(shepard.grams > 1_000_000);
    assert.ok(warsof.grams > 100_000);
    const shown = estimateFetalWeightAll({ bpdMm: 90, hcMm: 320, acMm: 300, flMm: 65 });
    assert.deepEqual(shown.map((item) => item.formula), ["hadlock4_bpd_hc_ac_fl", "hadlock3_hc_ac_fl"]);
  });

  it("estimateFetalWeight prefers Hadlock4 when all params present", () => {
    const r = estimateFetalWeight({ bpdMm: 88, hcMm: 310, acMm: 290, flMm: 62 });
    assert.ok(r);
    assert.equal(r!.formula, "hadlock4_bpd_hc_ac_fl");
  });
});

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { evaluateArchiveNorm, listArchiveCalculatorCards, listArchiveTableParameters } from "./evaluateArchiveNorm";

describe("evaluateArchiveNorm", () => {
  it("lists calculator cards; scans stay on the old cards only", () => {
    const cards = listArchiveCalculatorCards();
    assert.equal(cards.length, 98);
    const scans = cards.filter((c) => c.imageSrc);
    assert.equal(scans.length, 96);
    for (const c of scans) {
      assert.ok(c.imageSrc?.includes("/clinical/medvedev-archive/"));
    }
    for (const id of ["3.3", "3.5"]) {
      const card = cards.find((c) => c.tableId === id);
      assert.ok(card);
      assert.equal(card?.imageSrc, undefined);
      assert.equal(card?.verified, true);
    }
  });

  it("table 3.3 umbilical PI at 20 weeks is the 2024 book median", () => {
    const out = evaluateArchiveNorm({
      tableId: "3.3",
      gaWeeks: 20,
      gaDays: 0,
      value: 1.42,
    });
    assert.equal(out.ok, true);
    assert.equal(out.percentile, 50);
    assert.equal(out.reference?.p5, 1.05);
    assert.equal(out.reference?.p95, 1.79);
  });

  it("table 3.5 ductus venosus PI at 22 weeks is Altynnik 2018", () => {
    const out = evaluateArchiveNorm({
      tableId: "3.5",
      gaWeeks: 22,
      gaDays: 0,
      value: 0.72,
    });
    assert.equal(out.ok, true);
    assert.equal(out.percentile, 50);
    assert.equal(out.reference?.p5, 0.45);
    assert.equal(out.reference?.p95, 0.99);
  });

  it("table 2.17 sylvian @ 20w matches archive JSON", () => {
    const out = evaluateArchiveNorm({
      tableId: "2.17",
      gaWeeks: 20,
      gaDays: 0,
      value: 5.85,
    });
    assert.equal(out.ok, true);
    assert.equal(out.percentile, 50);
    assert.equal(out.reference?.p50, 5.85);
  });

  it("table 2.45 aortic isthmus @ 18w", () => {
    const out = evaluateArchiveNorm({
      tableId: "2.45",
      gaWeeks: 18,
      gaDays: 0,
      value: 2.04,
    });
    assert.equal(out.ok, true);
    assert.equal(out.percentile, 50);
  });

  it("table 2.5 multi-param FL @ 16w", () => {
    const params = listArchiveTableParameters("2.5");
    assert.ok(params.some((p) => p.id === "fl"));
    const out = evaluateArchiveNorm({
      tableId: "2.5",
      parameterId: "fl",
      gaWeeks: 16,
      gaDays: 0,
      value: 20,
    });
    assert.equal(out.ok, true);
    assert.equal(out.percentile, 50);
  });

  it("table 1.10 FHR @ 10w", () => {
    const out = evaluateArchiveNorm({
      tableId: "1.10",
      gaWeeks: 10,
      gaDays: 0,
      value: 170,
    });
    assert.equal(out.ok, true);
    assert.equal(out.percentile, 50);
  });

  it("dating_inverse 1.1 MSD", () => {
    const out = evaluateArchiveNorm({
      tableId: "1.1",
      value: 8,
    });
    assert.equal(out.ok, true);
    assert.ok(out.gaUsed);
  });
});

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  getOradsReferatCaseGroups,
  getReferatCasesForWizardNode,
} from "./referatCaseGroups";

describe("referatCaseGroups", () => {
  it("groups cases with images by section", () => {
    const groups = getOradsReferatCaseGroups("ru");
    assert.ok(groups.length >= 4);
    const allIds = groups.flatMap((g) => g.cases.map((c) => c.id));
    assert.ok(allIds.includes("case-01"));
    assert.ok(allIds.includes("case-10"));
    assert.ok(!allIds.includes("case-11"));
  });

  it("returns wizard-linked cases for color score node", () => {
    const cases = getReferatCasesForWizardNode("step5_cystic_solid_cs", "ru");
    assert.equal(cases.some((c) => c.id === "case-07"), true);
  });
});
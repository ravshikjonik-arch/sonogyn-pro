import assert from "node:assert/strict";
import test from "node:test";

import { assessCervicalLength, buildCervicalProtocol, defaultCervicalInput } from "./cervicalLengthAssessment";

test("empty cervical length does not form a risk conclusion", () => {
  const a = assessCervicalLength(defaultCervicalInput);
  assert.equal(a.risk, "insufficient");
  assert.match(buildCervicalProtocol(defaultCervicalInput), /не сформировано/);
  assert.doesNotMatch(buildCervicalProtocol(defaultCervicalInput), /Рутинное наблюдение/);
});

test("length below and at the existing 25 mm boundary", () => {
  const short = assessCervicalLength({ ...defaultCervicalInput, cervicalLengthMm: 24, funnelShape: "none" });
  const at = assessCervicalLength({ ...defaultCervicalInput, cervicalLengthMm: 25, funnelShape: "none" });
  assert.equal(short.risk, "short");
  assert.equal(at.risk, "normal");
});

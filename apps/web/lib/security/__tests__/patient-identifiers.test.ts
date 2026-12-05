import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { findPatientIdentifiers } from "../patient-identifiers";

describe("findPatientIdentifiers", () => {
  it("allows an anonymized clinical note", () => {
    const result = findPatientIdentifiers(
      "Женщина 45 лет. Правый яичник: однокамерное образование 32×28 мм, O-RADS US 3. Эндометрий 8 мм.",
    );
    assert.equal(result.ok, true);
  });

  it("rejects a Russian mobile phone and names it", () => {
    const result = findPatientIdentifiers("Связаться +7 (916) 123-45-67 после осмотра");
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.deepEqual(result.kinds, ["phone"]);
      assert.match(result.message, /мобильный телефон/);
    }
  });

  it("rejects a compact 8-prefix mobile and does not also call it a SNILS", () => {
    const result = findPatientIdentifiers("тел. 89161234567");
    assert.equal(result.ok, false);
    if (!result.ok) assert.deepEqual(result.kinds, ["phone"]);
  });

  it("rejects SNILS with separators and a plain 11-digit token", () => {
    const separated = findPatientIdentifiers("СНИЛС 112-233-445 95");
    assert.equal(separated.ok, false);
    if (!separated.ok) assert.deepEqual(separated.kinds, ["snils"]);

    const plain = findPatientIdentifiers("номер 11223344595 в направлении");
    assert.equal(plain.ok, false);
    if (!plain.ok) assert.deepEqual(plain.kinds, ["snils"]);
  });

  it("rejects a 16-digit OMS policy with or without the word полис", () => {
    const result = findPatientIdentifiers("полис 1234567890123456");
    assert.equal(result.ok, false);
    if (!result.ok) assert.deepEqual(result.kinds, ["oms"]);

    const grouped = findPatientIdentifiers("1234 5678 9012 3456");
    assert.equal(grouped.ok, false);
    if (!grouped.ok) assert.ok(grouped.kinds.includes("oms"));
  });

  it("rejects a passport series and number", () => {
    const spaced = findPatientIdentifiers("паспорт 4510 123456");
    assert.equal(spaced.ok, false);
    if (!spaced.ok) assert.deepEqual(spaced.kinds, ["passport"]);

    const grouped = findPatientIdentifiers("45 10 123456");
    assert.equal(grouped.ok, false);
    if (!grouped.ok) assert.deepEqual(grouped.kinds, ["passport"]);
  });

  it("names every distinct kind in one message", () => {
    const result = findPatientIdentifiers("89161234567 и полис 1234567890123456");
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.deepEqual(result.kinds, ["phone", "oms"]);
      assert.match(result.message, /мобильный телефон/);
      assert.match(result.message, /полис ОМС/);
    }
  });
});

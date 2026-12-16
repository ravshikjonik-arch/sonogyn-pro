import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RF_LAWS, searchLaws } from "./laws";

describe("Законы РФ", () => {
  it("держит стартовый список в одной папке и ссылки только на pravo.gov.ru", () => {
    assert.equal(RF_LAWS.length, 15);
    const ids = new Set(RF_LAWS.map((law) => law.id));
    assert.equal(ids.size, 15);
    const portalIds = new Set<number>();
    for (const law of RF_LAWS) {
      assert.match(law.sourceUrl, /^https:\/\/pravo\.gov\.ru\/proxy\/ips\/\?docbody=&nd=\d+$/);
      assert.equal(law.title.includes("действует"), false);
      assert.equal(Number.isInteger(law.portalDocId) && law.portalDocId > 0, true);
      portalIds.add(law.portalDocId);
    }
    assert.equal(portalIds.size, 15);
  });

  it("ищет по номеру, не путая 15-ФЗ с 152-ФЗ и 157-ФЗ", () => {
    assert.deepEqual(
      searchLaws(RF_LAWS, "323").map((law) => law.id),
      ["323-fz"],
    );
    assert.deepEqual(
      searchLaws(RF_LAWS, "15").map((law) => law.id),
      ["15-fz"],
    );
    assert.deepEqual(
      searchLaws(RF_LAWS, "2300-1").map((law) => law.id),
      ["2300-1"],
    );
  });

  it("ищет по названию и фильтрует категорию на том же списке", () => {
    assert.deepEqual(
      searchLaws(RF_LAWS, "персональн").map((law) => law.id),
      ["152-fz"],
    );
    assert.deepEqual(
      searchLaws(RF_LAWS, "", "medicines").map((law) => law.id),
      ["61-fz", "3-fz"],
    );
    assert.deepEqual(
      searchLaws(RF_LAWS, "", "rights").map((law) => law.id),
      ["323-fz"],
    );
    assert.deepEqual(searchLaws(RF_LAWS, "нет такого закона"), []);
  });
});

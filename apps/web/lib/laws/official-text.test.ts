import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { pickActualRedaction, portalRedactionDate, sanitizeOfficialLawHtml } from "./official-text";

describe("официальный текст закона", () => {
  it("берёт редакцию, которую портал сам помечает как показываемую", () => {
    const picked = pickActualRedaction([
      { redid: 1, reddate: "20111121", actual: false, hascontent: true, statename: "исходная" },
      { redid: 2, reddate: "20260804", actual: true, hascontent: true },
      { redid: 3, reddate: "20270101", actual: false, hascontent: true },
    ]);
    assert.equal(picked?.redid, 2);
  });

  it("не подставляет редакцию, если портал ни одну не пометил", () => {
    assert.equal(pickActualRedaction([{ redid: 1, reddate: "20111121", actual: false }]), null);
  });

  it("читает дату редакции портала", () => {
    assert.equal(portalRedactionDate("20260804"), "2026-08-04");
    assert.equal(portalRedactionDate("2026"), null);
  });

  it("оставляет слова закона и убирает команды портала", () => {
    const out = sanitizeOfficialLawHtml(
      '<p>Статья 1. Предмет</p><span class="cmd" cmdprm="gohash=abc">от 02.12.2019 № 399-ФЗ</span><script>alert(1)</script><a href="javascript:alert(1)">ссылка</a>',
    );
    assert.match(out, /Статья 1\. Предмет/);
    assert.match(out, /399-ФЗ/);
    assert.doesNotMatch(out, /script|cmdprm|javascript|href/i);
  });
});

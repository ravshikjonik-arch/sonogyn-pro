import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildOfficialKrDocument,
  rubricatorIdFromOfficialUrl,
  sanitizeOfficialKrHtml,
} from "./official-kr";

describe("текст клинической рекомендации", () => {
  it("берёт номер только из карточки рубрикатора", () => {
    assert.equal(
      rubricatorIdFromOfficialUrl("https://cr.minzdrav.gov.ru/preview-cr/1096_1"),
      "1096_1",
    );
    assert.equal(rubricatorIdFromOfficialUrl("https://cr.minzdrav.gov.ru/"), null);
    assert.equal(rubricatorIdFromOfficialUrl("https://example.com/preview-cr/1096_1"), null);
  });

  it("оставляет текст рекомендации и убирает команды", () => {
    const out = sanitizeOfficialKrHtml(
      '<p>Определение.</p><script>alert(1)</script><img src="https://evil.example/a.png" onerror="alert(1)"><img src="data:image/svg+xml;base64,PHN2Zy8+">',
    );
    assert.match(out, /Определение/);
    assert.doesNotMatch(out, /script|onerror|evil|svg/i);
  });

  it("показывает разделы рубрикатора, а не исходный файл целиком", () => {
    const doc = buildOfficialKrDocument("1096_1", {
      publish_date: "2026-12-02T13:41:03.037",
      apply_status: "Применяется",
      obj: {
        sections: [
          { title: "Исходный документ", content: "<p>Старый полный файл, который не надо дублировать на странице целиком.</p>" },
          { title: "1.1 Определение", content: "<p>Определение заболевания или состояния для проверки, что на странице остаётся текст раздела, а не исходный файл.</p><script>bad()</script>" },
          { title: "Ключевые слова", content: "", data: [{ title: "Слово", content: "бартолинова <железа>" }] },
          { title: "Пустой раздел", content: "   " },
        ],
      },
    });
    assert.equal(doc.publishDate, "2026-12-02");
    assert.equal(doc.portalStatus, "Применяется");
    assert.deepEqual(
      doc.sections.map((section) => section.title),
      ["1.1 Определение", "Ключевые слова"],
    );
    assert.match(doc.sections[0]?.html ?? "", /Определение заболевания или состояния/);
    assert.doesNotMatch(doc.sections[0]?.html ?? "", /script/);
    assert.match(doc.sections[1]?.html ?? "", /бартолинова &lt;железа&gt;/);
    assert.doesNotMatch(JSON.stringify(doc), /Старый полный файл/);
  });
});

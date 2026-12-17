import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildOfficialDzmDocument, mosDocumentIdFromOfficialUrl, sanitizeOfficialDzmHtml } from "./official-dzm";

describe("текст приказа ДЗМ", () => {
  it("берёт номер только со страницы акта ДЗМ", () => {
    assert.equal(
      mosDocumentIdFromOfficialUrl("https://www.mos.ru/dzdrav/documents/department-acts/view/337063220/"),
      "337063220",
    );
    assert.equal(mosDocumentIdFromOfficialUrl("https://www.mos.ru/dzdrav/documents/"), null);
    assert.equal(mosDocumentIdFromOfficialUrl("https://example.com/dzdrav/documents/department-acts/view/337063220/"), null);
  });

  it("оставляет текст приказа и убирает команды", () => {
    const out = sanitizeOfficialDzmHtml('<p>ПРИКАЗЫВАЮ:</p><script>alert(1)</script><a href="https://evil.example">ссылка</a>');
    assert.match(out, /ПРИКАЗЫВАЮ/);
    assert.match(out, /ссылка/);
    assert.doesNotMatch(out, /script|href|evil/i);
  });

  it("берёт текст и имена файлов из ответа портала", () => {
    const body = `<p>${"Текст приказа на странице mos.ru. ".repeat(4)}</p>`;
    const doc = buildOfficialDzmDocument("337063220", {
      items: [
        {
          text: body,
          date_published: "2025-12-30 00:00:00",
          attachments: [{ name: "Графическая версия" }, { name: "" }],
        },
      ],
    });
    assert.equal(doc.publishedAt, "2025-12-30");
    assert.deepEqual(doc.attachments, ["Графическая версия", "Файл без названия"]);
    assert.match(doc.html, /Текст приказа/);
  });
});

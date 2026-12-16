import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { buildPageShareLinks, pageShareAllowed, shareUrlForPage } from "./page-share";

describe("page share", () => {
  it("allows laws, guidelines and the appointment desk", () => {
    assert.equal(pageShareAllowed("/tools/refs/zakony-rf"), true);
    assert.equal(pageShareAllowed("/tools/refs/guidelines/kr-mz-rf-776-v2"), true);
    assert.equal(pageShareAllowed("/tools/calc/appointment"), true);
  });

  it("hides patient cards, profile, chat and admin", () => {
    assert.equal(pageShareAllowed("/patients/abc"), false);
    assert.equal(pageShareAllowed("/profile"), false);
    assert.equal(pageShareAllowed("/profile/patients/1"), false);
    assert.equal(pageShareAllowed("/cases"), false);
    assert.equal(pageShareAllowed("/admin/users"), false);
    assert.equal(pageShareAllowed("/workspace/study-1"), false);
  });

  it("keeps the page link and drops patient fields from the query", () => {
    const href =
      "https://sonogyn-pro.ru/tools/refs/zakony-rf?q=323&patient=ivanova&token=secret#art-20";
    assert.equal(
      shareUrlForPage(href),
      "https://sonogyn-pro.ru/tools/refs/zakony-rf?q=323#art-20",
    );
    assert.equal(shareUrlForPage("https://sonogyn-pro.ru/patients/1"), null);
  });

  it("builds mail and messenger links from the title and url only", () => {
    const links = buildPageShareLinks({
      title: "323-ФЗ | SonoGyn Pro",
      url: "https://sonogyn-pro.ru/tools/refs/zakony-rf",
    });
    assert.equal(links.title, "323-ФЗ");
    assert.match(links.text, /не диагноз/);
    assert.match(links.text, /не юридическое заключение/);
    assert.equal(links.text.includes("РОССИЙСКАЯ ФЕДЕРАЦИЯ"), false);
    assert.match(decodeURIComponent(links.mailto), /323-ФЗ/);
    assert.match(decodeURIComponent(links.mailto), /zakony-rf/);
    assert.match(links.telegram, /^https:\/\/t\.me\/share\/url\?/);
    assert.match(links.whatsapp, /^https:\/\/wa\.me\/\?text=/);
  });
});

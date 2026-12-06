import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { presentTutorAnswer } from "./tutor-guard";

describe("presentTutorAnswer", () => {
  it("без цитаты не выпускает фразу про клиническую рекомендацию", () => {
    const out = presentTutorAnswer(
      "Откройте калькулятор O-RADS. Категорию считает он.",
      "Это клиническая рекомендация Минздрава.",
      [],
    );
    assert.equal(out, "Откройте калькулятор O-RADS. Категорию считает он.");
    assert.equal(/клиническ(?:ая|ой|ую) рекомендац/i.test(out), false);
  });
});

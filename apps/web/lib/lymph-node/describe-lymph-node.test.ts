import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  describeLymphNodeWorksheet,
  emptyLymphNodeWorksheet,
  formatOneDecimalComma,
  lymphNodeLongShortRatio,
} from "./describe-lymph-node";

describe("describeLymphNodeWorksheet", () => {
  it("omits L/S and any zero when both axes are empty", () => {
    const text = describeLymphNodeWorksheet({
      ...emptyLymphNodeWorksheet(),
      longAxisMm: null,
      shortAxisMm: null,
    });

    assert.equal(lymphNodeLongShortRatio(null, null), null);
    assert.equal(lymphNodeLongShortRatio(0, 0), null);
    assert.equal(text.includes("L/S"), false);
    assert.equal(text.includes("0"), false);
    assert.match(text, /Локализация не выбрана/);
  });

  it("formats 18 mm and 7 mm as the ratio 2,6", () => {
    const text = describeLymphNodeWorksheet({
      ...emptyLymphNodeWorksheet(),
      longAxisMm: 18,
      shortAxisMm: 7,
    });

    assert.equal(formatOneDecimalComma(18 / 7), "2,6");
    assert.match(text, /L\/S: 2,6/);
    assert.equal(text.includes("0"), false);
    assert.equal(text.includes("2.6"), false);
  });

  it("says color Doppler was not performed and does not call the node avascular", () => {
    const text = describeLymphNodeWorksheet({
      ...emptyLymphNodeWorksheet(),
      cdcPerformed: false,
      vascularity: "avascular",
    });

    assert.match(text, /ЦДК не выполнялось/);
    assert.equal(text.toLowerCase().includes("аваскулярн"), false);
  });

  it("leaves the hilum out of the description while it is not assessed", () => {
    const text = describeLymphNodeWorksheet({
      ...emptyLymphNodeWorksheet(),
      hilum: "not_assessed",
      hilumValue: "preserved",
      shape: "detected",
      shapeValue: "oval",
      cdcPerformed: false,
      vascularity: "hilar",
    });

    assert.equal(text.toLowerCase().includes("ворот"), false);
    assert.match(text, /Форма: овальная/);
  });

  it("says the physician did not find the hilum and does not attribute that to a model", () => {
    const text = describeLymphNodeWorksheet({
      ...emptyLymphNodeWorksheet(),
      hilum: "not_detected",
    });

    assert.match(text, /Жировые ворота: врач осмотрел и не обнаружил их/);
    assert.doesNotMatch(text, /модель[^.\n]*обнаруж/);
    assert.doesNotMatch(text, /детектор[^.\n]*обнаруж/);
    assert.match(text, /Это бланк врача, не заключение и не результат модели\. Детектор не подключён\.$/);
  });

  it("says elastography was not performed and drops a leftover number", () => {
    const text = describeLymphNodeWorksheet({
      ...emptyLymphNodeWorksheet(),
      elastographyPerformed: false,
      elastographyValue: 12.5,
      elastographyUnit: "kpa",
    });

    assert.match(text, /Эластография не выполнялась/);
    assert.equal(text.includes("12"), false);
    assert.equal(text.includes("кПа"), false);
  });
});

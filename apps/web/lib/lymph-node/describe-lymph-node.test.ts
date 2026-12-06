import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  describeLymphNodeWorksheet,
  emptyLymphNodeWorksheet,
  formatOneDecimalComma,
  lymphNodeLimitations,
  lymphNodeLongShortRatio,
  objectContainContentBox,
  segmentMillimetres,
  segmentPixels,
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

  it("describes neck size, hilar color Doppler and peripheral power Doppler without an extra pattern", () => {
    const text = describeLymphNodeWorksheet({
      ...emptyLymphNodeWorksheet(),
      location: "neck",
      longAxisMm: 18,
      shortAxisMm: 7,
      cdcPerformed: true,
      vascularity: "hilar",
      ediPerformed: true,
      ediVascularity: "peripheral",
    });

    assert.match(text, /Локализация: шея\./);
    assert.match(text, /Длинная ось: 18 мм\./);
    assert.match(text, /Короткая ось: 7 мм\./);
    assert.equal(text.split("\n").find((line) => line.startsWith("ЦДК")), "ЦДК выполнялось. Васкуляризация: воротный.");
    assert.equal(text.split("\n").find((line) => line.startsWith("ЭДК")), "ЭДК выполнялось. Васкуляризация: периферический.");
    assert.equal(text.includes("смешанный"), false);
    assert.equal(text.includes("аваскулярный"), false);
    assert.equal(text.includes("неясно"), false);
    assert.match(text, /Это бланк врача, не заключение и не результат модели\. Детектор не подключён\.$/);
  });

  it("says power Doppler was not performed and does not mention a peripheral EDI pattern", () => {
    const text = describeLymphNodeWorksheet({
      ...emptyLymphNodeWorksheet(),
      cdcPerformed: true,
      vascularity: "hilar",
      ediPerformed: false,
      ediVascularity: "peripheral",
    });

    assert.equal(text.split("\n").find((line) => line.startsWith("ЭДК")), "ЭДК не выполнялось.");
    assert.equal(text.includes("периферический"), false);
    assert.match(text, /ЦДК выполнялось\. Васкуляризация: воротный\./);
    assert.deepEqual(lymphNodeLimitations({ cdcPerformed: true, ediPerformed: false, elastographyPerformed: true }), [
      "Детектор не подключён",
      "ЭДК не выполнялось",
    ]);
  });

  it("appends the attached-frame note only to the Doppler sentence whose frame is confirmed", () => {
    const text = describeLymphNodeWorksheet({
      ...emptyLymphNodeWorksheet(),
      cdcPerformed: true,
      vascularity: "not_assessed",
      cdiFrameAttached: true,
      ediPerformed: true,
      ediVascularity: "not_assessed",
      ediFrameAttached: false,
    });

    assert.equal(text.split("\n").find((line) => line.startsWith("ЦДК")), "ЦДК выполнялось. Кадр приложен.");
    assert.equal(text.split("\n").find((line) => line.startsWith("ЭДК")), "ЭДК выполнялось.");
  });

  it("converts a 10 mm scale on a 200×100 image into an 18 mm long axis and a 7 mm short axis", () => {
    const naturalWidth = 200;
    const naturalHeight = 100;
    const scalePx = segmentPixels({ x: 0, y: 0.5 }, { x: 0.5, y: 0.5 }, naturalWidth, naturalHeight);
    const longPx = segmentPixels({ x: 0, y: 0.5 }, { x: 0.9, y: 0.5 }, naturalWidth, naturalHeight);
    const shortPx = segmentPixels({ x: 0.5, y: 0 }, { x: 0.5, y: 0.7 }, naturalWidth, naturalHeight);

    assert.equal(scalePx, 100);
    assert.equal(segmentMillimetres(longPx, scalePx, 10), 18);
    assert.equal(segmentMillimetres(shortPx, scalePx, 10), 7);
    assert.equal(segmentMillimetres(longPx, scalePx, 0), null);
    assert.equal(segmentMillimetres(longPx, null, 10), null);
    assert.equal(segmentPixels({ x: -0.01, y: 0 }, { x: 0.5, y: 0 }, naturalWidth, naturalHeight), null);
    assert.equal(segmentPixels({ x: 0, y: 0 }, { x: 0, y: 0 }, naturalWidth, naturalHeight), null);

    assert.deepEqual(objectContainContentBox(200, 100, 200, 50), { left: 0, top: 25, width: 200, height: 50 });
    assert.deepEqual(objectContainContentBox(200, 100, 50, 100), { left: 75, top: 0, width: 50, height: 100 });
    assert.equal(objectContainContentBox(0, 100, 200, 100), null);
  });
});

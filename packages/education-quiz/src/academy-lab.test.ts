import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ACADEMY_ANATOMY,
  ACADEMY_ATTRIBUTION,
  ACADEMY_MATCH,
  ACADEMY_MCQ,
  ACADEMY_PATH,
  ACADEMY_SCENARIO,
  missedScenarioChoices,
  scoreMatch,
  stepScenario,
} from "./academy-lab";
import { filterQuizQuestions } from "./helpers";
import { decideReview } from "./review-gate";

describe("academy lab", () => {
  it("маршрут из трёх шагов ведёт в калькулятор, банк с источником и повтор ошибки", () => {
    assert.equal(ACADEMY_PATH.length, 3);
    assert.match(ACADEMY_PATH[0]!.href, /orads-calculator/);
    assert.match(ACADEMY_PATH[1]!.href, /rcog-green-top\/quiz/);
    assert.match(ACADEMY_PATH[2]!.href, /#mistakes/);
  });

  it("сценарий из четырёх узлов, без имени и без снимка, и он не утверждается", () => {
    assert.equal(ACADEMY_SCENARIO.nodes.length, 4);
    const blob = JSON.stringify(ACADEMY_SCENARIO);
    assert.equal(blob.includes("дата рождения"), false);
    assert.equal(blob.includes("ФИО"), false);
    assert.equal(blob.includes("телефон"), false);
    const gate = decideReview({
      nextStatus: "approved",
      sourceId: ACADEMY_SCENARIO.sourceId,
      sourceStatus: ACADEMY_SCENARIO.sourceStatus,
    });
    assert.equal(gate.ok, false);
  });

  it("неверный ход помечается, верный доходит до разбора", () => {
    const wrong = stepScenario("n1", "invent-category");
    assert.equal(wrong?.miss, true);
    assert.equal(wrong?.nextId, "n3");
    const fixed = stepScenario("n3", "back-to-signs");
    assert.equal(fixed?.finished, true);
    assert.deepEqual(missedScenarioChoices(["invent-category", "open-calc"]), ["invent-category"]);
  });

  it("пять русских подписей помечены как текст SonoGyn, атрибуция CC BY видна без мешей", () => {
    assert.equal(ACADEMY_ANATOMY.length, 5);
    assert.equal(ACADEMY_ATTRIBUTION.meshesLoaded, false);
    assert.match(ACADEMY_ATTRIBUTION.text, /CC BY 4\.0/);
    assert.match(ACADEMY_ATTRIBUTION.text, /текст SonoGyn/);
    assert.match(ACADEMY_MATCH.note, /Текст SonoGyn/);
  });

  it("сопоставление считает только верные пары", () => {
    assert.deepEqual(scoreMatch({ uterus: "uterus", ovary: "bladder", bladder: "bladder" }), {
      correct: 2,
      total: 3,
    });
  });

  it("повтор ошибки оставляет только неверный ответ", () => {
    const questions = [
      {
        ...ACADEMY_MCQ,
        category: "terminology",
        level: "doctor" as const,
        options: ACADEMY_MCQ.options,
      },
    ];
    const left = filterQuizQuestions(questions, { [ACADEMY_MCQ.id]: "incorrect" }, "mistakes");
    assert.equal(left.length, 1);
    const none = filterQuizQuestions(questions, { [ACADEMY_MCQ.id]: "correct" }, "mistakes");
    assert.equal(none.length, 0);
  });
});

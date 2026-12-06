import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { Rating } from "ts-fsrs";

import { reviveCard, scheduleRecall, serializeCard, weakCompetencies } from "./recall";

const now = new Date("2026-12-06T09:00:00.000Z");

describe("scheduleRecall", () => {
  it("одинаковый ответ в один момент даёт одну дату", () => {
    const first = scheduleRecall(null, Rating.Good, now);
    const second = scheduleRecall(null, Rating.Good, now);
    assert.equal(first.card.due.toISOString(), second.card.due.toISOString());
    assert.ok(first.card.due.getTime() > now.getTime());
  });

  it("оценка Again ближе, чем Good", () => {
    const again = scheduleRecall(null, Rating.Again, now);
    const good = scheduleRecall(null, Rating.Good, now);
    assert.ok(again.card.due.getTime() < good.card.due.getTime());
  });

  it("карточка переживает JSON и продолжает расписание", () => {
    const first = scheduleRecall(null, Rating.Good, now);
    const restored = reviveCard(serializeCard(first.card));
    const later = new Date("2026-12-07T09:00:00.000Z");
    const next = scheduleRecall(restored, Rating.Good, later);
    assert.ok(next.card.reps > restored.reps);
  });
});

describe("weakCompetencies", () => {
  it("помечает тему с низкой долей верных ответов", () => {
    const codes = weakCompetencies([
      { code: "orads", attempts: 4, correct: 1 },
      { code: "fmf", attempts: 4, correct: 4 },
      { code: "iota", attempts: 1, correct: 0 },
    ]);
    assert.deepEqual(codes, ["orads"]);
  });
});

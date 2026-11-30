import assert from "node:assert/strict";
import { test } from "node:test";
import {
  mecData,
  mecMethods,
  mecConditions,
  mecLegend,
  mecLookup,
  mecCategory,
  mecPack,
  pregnancyCheck,
  missedCoc,
} from "./index.js";

// ——— реестр: структурные инварианты ———

test("реестр: 10 методов, 14 состояний, легенда 1–4, дисклеймер врача", () => {
  assert.equal(mecMethods().length, 10);
  assert.equal(mecConditions().length, 14);
  assert.deepEqual(Object.keys(mecLegend()).sort(), ["1", "2", "3", "4"]);
  assert.ok(mecData().disclaimer.includes("решение за врачом"));
});

test("реестр: все ячейки в диапазоне 1–4, начало и продолжение, атрибуция", () => {
  const data = mecData();
  const ids = new Set(data.methods.map((m) => m.id));
  for (const c of data.conditions) {
    const keys = Object.keys(c.rows);
    assert.equal(keys.length, 10, `состояние ${c.id}: 10 методов`);
    for (const k of keys) {
      assert.ok(ids.has(k), `состояние ${c.id}: неизвестный метод ${k}`);
      const cell = c.rows[k as keyof typeof c.rows] as unknown[];
      assert.ok(cell[0] >= 1 && cell[0] <= 4, `${c.id}/${k}: начало 1–4`);
      assert.ok(cell[1] >= 1 && cell[1] <= 4, `${c.id}/${k}: продолжение 1–4`);
    }
  }
  assert.ok(data.document.includes("MEC"));
  assert.ok(data.year >= 2026);
});

// ——— движок: lookup ———

test("мигрень с аурой: КОК 4/4 (запрещён), ВМС-медь 1/1", () => {
  const cat = mecCategory("migraine_aura", "coc");
  assert.ok(cat);
  assert.equal(cat.start, 4);
  assert.equal(cat.cont, 4);
  const cu = mecCategory("migraine_aura", "cuIud");
  assert.deepEqual([cu?.start, cu?.cont], [1, 1]);
});

test("курение ≥35: КОК 4; курение <35: КОК 2", () => {
  assert.equal(mecCategory("smoking_ge35", "coc")?.start, 4);
  assert.equal(mecCategory("smoking_lt35", "coc")?.start, 2);
});

test("ВТЭО: высокий риск КОК 4, низкий риск КОК 3; ДМПА продолжение 3", () => {
  assert.equal(mecCategory("vte_high", "coc")?.start, 4);
  assert.equal(mecCategory("vte_low", "coc")?.start, 3);
  assert.equal(mecCategory("vte_high", "dmpa")?.cont, 3);
});

test("рак молочной железы: все гормональные 4, ВМС-медь 1", () => {
  assert.equal(mecCategory("breast_cancer", "pop")?.start, 4);
  assert.equal(mecCategory("breast_cancer", "dmpa")?.cont, 4);
  assert.equal(mecCategory("breast_cancer", "cuIud")?.start, 1);
});

test("ВЗОМТ: ВМС начало 4 / продолжение 3 (разные категории)", () => {
  const lng = mecCategory("pid_current", "lngIus");
  assert.deepEqual([lng?.start, lng?.cont], [4, 3]);
  const cu = mecCategory("pid_current", "cuIud");
  assert.deepEqual([cu?.start, cu?.cont], [4, 3]);
});

test("послеродовый с ГВ 0–21 день: КОК 4, ВМС-ЛНГ 4, имплант 2", () => {
  assert.equal(mecCategory("pp_bf_early", "coc")?.start, 4);
  assert.equal(mecCategory("pp_bf_early", "lngIus")?.start, 4);
  assert.equal(mecCategory("pp_bf_early", "implant")?.start, 2);
});

test("ожирение: примечание про пластырь ≥90 кг (КР МЗ РФ 2026) присутствует", () => {
  const patch = mecCategory("bmi30", "patch");
  assert.ok(patch?.note?.includes("90 кг"));
});

test("lookup неизвестного состояния → null; lookup выдает атрибуцию и дисклеймер", () => {
  assert.equal(mecLookup("нет_такого"), null);
  assert.equal(mecCategory("нет_такого", "coc"), null);
  const res = mecLookup("migraine_aura");
  assert.ok(res);
  assert.equal(res.rows.length, 10);
  assert.ok(res.attribution.organization.length > 1);
  assert.ok(res.disclaimer.includes("решение за врачом"));
});

// ——— mecPack: интеграция с шиной знаний ———

test("mecPack: ≥15 чанков с нозологией contraception и дисклеймером", () => {
  const pack = mecPack();
  assert.equal(pack.id, "contraception-mec-ru");
  assert.equal(pack.nosology, "contraception");
  assert.ok(pack.chunks.length >= 15);
  for (const c of pack.chunks) {
    assert.deepEqual(c.nosology, ["contraception"]);
    assert.ok(c.text.includes("решение за врачом"));
    assert.ok(c.citation.year >= 2026);
  }
  const mig = pack.chunks.find((c) => c.id === "mec-migraine_aura");
  assert.ok(mig?.text.includes("КОК (комбинированные оральные)"));
});

// ——— SPR-движки ———

test("pregnancyCheck: все «нет» → не исключена; один «да» → исключена, критерий указан", () => {
  const no = pregnancyCheck({ c1: false, c2: false, c3: false, c4: false, c5: false, c6: false });
  assert.equal(no.excluded, false);
  assert.deepEqual(no.matchedCriteria, []);
  const yes = pregnancyCheck({ c1: false, c2: true, c3: false, c4: false, c5: false, c6: false });
  assert.equal(yes.excluded, true);
  assert.deepEqual(yes.matchedCriteria, ["c2"]);
  assert.ok(yes.disclaimer.includes("решение за врачом"));
  assert.equal(yes.criteria.length, 6);
});

test("pregnancyCheck: массив ответов тоже принимается", () => {
  const byArray = pregnancyCheck([false, false, true, false, false, false]);
  assert.equal(byArray.excluded, true);
  assert.deepEqual(byArray.matchedCriteria, ["c3"]);
});

test("missedCoc: 0 — ничего; 1 — без барьера; ≥2 — барьер 7 дней + ЭК + досрочная новая пачка", () => {
  const z = missedCoc(0);
  assert.equal(z.backupDays, 0);
  assert.equal(z.considerEc, false);

  const one = missedCoc(1);
  assert.equal(one.backupDays, 0);
  assert.equal(one.considerEc, false);
  assert.ok(one.steps[0].includes("как можно скорее"));

  const many = missedCoc(3);
  assert.equal(many.backupDays, 7);
  assert.equal(many.considerEc, true);
  assert.ok(many.steps.join(" ").includes("7 дней"));
  assert.ok(many.steps.join(" ").includes("экстренную контрацепцию"));
  assert.ok(many.steps.join(" ").includes("новую"));
  assert.ok(many.disclaimer.includes("решение за врачом"));
});

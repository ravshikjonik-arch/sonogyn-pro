/**
 * Тесты «Калькуляторов 2.0» (изменение №11): PUL, ВТЭО, ГСД, FIGO ×3, ПРК,
 * лабораторные индексы, ROMA, пак знаний. Границы порогов проверяются строго.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { evaluatePul } from "./pul";
import { evaluateVteObstetric, VTE_FACTORS } from "./vteOb";
import { evaluateGdm } from "./gdm";
import { stageCervix, stageEndometrium, stageOvary } from "./figoStaging";
import { evaluatePph } from "./pph";
import { homaIr, fai, cockroftGault, ckdepi2021 } from "./labIndices";
import { romaIndex } from "./roma";
import { calc2Pack } from "./calc2Pack";

// ---------- PUL ----------
test("PUL: рост ≥1.66 → вероятна маточная", () => {
  const r = evaluatePul({ hcg0: 100, hcg48: 180 });
  assert.equal(r.category, "likely_viable");
  assert.ok(r.ratio && r.ratio >= 1.66);
});
test("PUL: падение <0.5 → вероятен регресс", () => {
  const r = evaluatePul({ hcg0: 100, hcg48: 30 });
  assert.equal(r.category, "likely_failing");
});
test("PUL: промежуточная динамика → настороженность по эктопической", () => {
  const r = evaluatePul({ hcg0: 100, hcg48: 100 });
  assert.equal(r.category, "ectopic_concern");
});
test("PUL: нет пары β-ХГЧ → incomplete, список недостающего", () => {
  const r = evaluatePul({ hcg0: 100, hcg48: 0 });
  assert.equal(r.category, "incomplete");
  assert.ok(r.missing.length > 0);
  assert.ok(r.headline.includes("недостаточно"));
});
test("PUL: прогестерон и дискриминационный уровень дают флаги", () => {
  const r = evaluatePul({ hcg0: 3000, hcg48: 3300, progesteroneNgMl: 2 });
  assert.ok(r.flags.some((f) => f.includes("≥2000")));
  assert.ok(r.flags.some((f) => f.includes("<5")));
});

// ---------- ВТЭО ----------
test("ВТЭО: антенатальные границы 1/2/3 → низкий/промежуточный/высокий", () => {
  const low = evaluateVteObstetric({ antenatalFactorIds: ["ageGe35"], includePostnatal: false });
  assert.equal(low.antenatalScore, 1);
  assert.equal(low.group, "low");
  const mid = evaluateVteObstetric({ antenatalFactorIds: ["ageGe35", "bmiGe30"], includePostnatal: false });
  assert.equal(mid.group, "intermediate");
  const high = evaluateVteObstetric({ antenatalFactorIds: ["ageGe35", "bmiGe30", "smoking"], includePostnatal: false });
  assert.equal(high.group, "high");
});
test("ВТЭО: послеродовые 1 → низкий, 2 → высокий", () => {
  const low = evaluateVteObstetric({ antenatalFactorIds: [], postnatalFactorIds: ["instrumental"] });
  assert.equal(low.postnatalScore, 1);
  assert.equal(low.group, "low");
  const high = evaluateVteObstetric({ antenatalFactorIds: [], postnatalFactorIds: ["instrumental", "cesarean"] });
  assert.equal(high.postnatalScore, 3);
  assert.equal(high.group, "high");
});
test("ВТЭО: ВТЭО в анамнезе = 4 балла → высокий; СГЯ = 4", () => {
  const prev = evaluateVteObstetric({ antenatalFactorIds: ["previousVte"], includePostnatal: false });
  assert.equal(prev.antenatalScore, 4);
  assert.equal(prev.group, "high");
  const ohss = VTE_FACTORS.find((f) => f.id === "ohss");
  assert.ok(ohss && ohss.antenatal === 4);
});

// ---------- ГСД ----------
test("ГСД: граница натощак 5.0 → норма, 5.1 → ГСД", () => {
  assert.equal(evaluateGdm({ fasting: 5.0, h2: 8.0 }).verdict, "normal");
  assert.equal(evaluateGdm({ fasting: 5.1, h2: 8.0 }).verdict, "gdm");
});
test("ГСД: 1 ч ≥10.0 → ГСД (при нормальных натощак/2 ч)", () => {
  const r = evaluateGdm({ fasting: 5.0, h1: 10.0, h2: 8.0 });
  assert.equal(r.verdict, "gdm");
});
test("ГСД: граница 2 ч 8.4 → норма, 8.5 → ГСД", () => {
  assert.equal(evaluateGdm({ fasting: 5.0, h2: 8.4 }).verdict, "normal");
  assert.equal(evaluateGdm({ fasting: 5.0, h2: 8.5 }).verdict, "gdm");
});
test("ГСД: натощак ≥7.0 → впервые выявленный СД", () => {
  const r = evaluateGdm({ fasting: 7.0, h2: 8.0 });
  assert.equal(r.verdict, "overt_dm");
  assert.ok(r.tactics.join(" ").includes("эндокринолог"));
});
test("ГСД: нет натощака/2 ч → incomplete", () => {
  const r = evaluateGdm({ h2: 8.0 } as never);
  assert.equal(r.verdict, "incomplete");
  assert.ok(r.missing.some((m) => m.includes("натощак")));
});
test("ГСД: натощак <4.0 → пометка гипогликемии", () => {
  const r = evaluateGdm({ fasting: 3.9, h2: 8.0 });
  assert.equal(r.verdict, "normal");
  assert.equal(r.rows[0].verdict, "гипогликемия");
});

// ---------- FIGO ----------
test("FIGO шейка: IB1/IB2/IB3 по размеру", () => {
  assert.equal(stageCervix({ tumorSizeMm: 20 }).stage, "IB1");
  assert.equal(stageCervix({ tumorSizeMm: 25 }).stage, "IB2");
  assert.equal(stageCervix({ tumorSizeMm: 50 }).stage, "IB3");
});
test("FIGO шейка: микроинвазия IA1/IA2, параметрий IIB, узлы IIIC1", () => {
  assert.equal(stageCervix({ invasionMm: 2 }).stage, "IA1");
  assert.equal(stageCervix({ invasionMm: 4 }).stage, "IA2");
  assert.equal(stageCervix({ tumorSizeMm: 30, parametrial: true }).stage, "IIB");
  assert.equal(stageCervix({ tumorSizeMm: 30, nodes: "pelvic" }).stage, "IIIC1");
});
test("FIGO шейка: гидронефроз IIIB, парааортальные IIIC2, IVA/IVB", () => {
  assert.equal(stageCervix({ hydronephrosis: true }).stage, "IIIB");
  assert.equal(stageCervix({ nodes: "paraAortic" }).stage, "IIIC2");
  assert.equal(stageCervix({ bladderRectalMucosa: true }).stage, "IVA");
  assert.equal(stageCervix({ distant: true }).stage, "IVB");
});
test("FIGO эндометрий: IA <50% / IB ≥50% миометрия", () => {
  assert.equal(stageEndometrium({ myometrialInvasion: "none" }).stage, "IA");
  assert.equal(stageEndometrium({ myometrialInvasion: "lt50" }).stage, "IA");
  assert.equal(stageEndometrium({ myometrialInvasion: "ge50" }).stage, "IB");
});
test("FIGO эндометрий: IIA железы / IIB строма шейки / IIIA / IIIC2", () => {
  assert.equal(stageEndometrium({ myometrialInvasion: "none", cervixGlands: true }).stage, "IIA");
  assert.equal(stageEndometrium({ myometrialInvasion: "ge50", cervixStroma: true }).stage, "IIB");
  assert.equal(stageEndometrium({ myometrialInvasion: "none", serosaOrAdnexa: true }).stage, "IIIA");
  assert.equal(stageEndometrium({ myometrialInvasion: "none", paraAortic: true }).stage, "IIIC2");
});
test("FIGO эндометрий: молекулярная классификация попадает в примечания", () => {
  const r = stageEndometrium({ myometrialInvasion: "none", molecular: "POLEmut" });
  assert.ok(r.notes.some((n) => n.includes("POLEmut")));
});
test("FIGO яичники: IA/IB, IC1/IC2/IC3", () => {
  assert.equal(stageOvary({ laterality: "one", rupture: "none" }).stage, "IA");
  assert.equal(stageOvary({ laterality: "both", rupture: "none" }).stage, "IB");
  assert.equal(stageOvary({ laterality: "one", rupture: "surgical" }).stage, "IC1");
  assert.equal(stageOvary({ laterality: "one", rupture: "preoperative" }).stage, "IC2");
  assert.equal(stageOvary({ laterality: "one", rupture: "none", positiveCytology: true }).stage, "IC3");
});
test("FIGO яичники: узлы IIIA1(i)/(ii), отсевы IIIA2/IIIB/IIIC", () => {
  assert.equal(stageOvary({ laterality: "one", rupture: "none", nodes: "le10mm" }).stage, "IIIA1(i)");
  assert.equal(stageOvary({ laterality: "one", rupture: "none", nodes: "gt10mm" }).stage, "IIIA1(ii)");
  assert.equal(stageOvary({ laterality: "one", rupture: "none", peritonealBeyondPelvis: "micro" }).stage, "IIIA2");
  assert.equal(stageOvary({ laterality: "one", rupture: "none", peritonealBeyondPelvis: "le2mm" }).stage, "IIIB");
  assert.equal(stageOvary({ laterality: "one", rupture: "none", peritonealBeyondPelvis: "gt2mm" }).stage, "IIIC");
});
test("FIGO яичники: IVA позитивный выпот, IVB отдалённые", () => {
  assert.equal(stageOvary({ laterality: "one", rupture: "none", pleuralEffusionPositive: true }).stage, "IVA");
  assert.equal(stageOvary({ laterality: "one", rupture: "none", distantParenchymal: true }).stage, "IVB");
});

// ---------- ПРК ----------
test("ПРК: влагалищные 499 → нет ПРК, 501 → ПРК (порог строго >500)", () => {
  assert.equal(evaluatePph({ mode: "vaginal", eblMl: 499 }).severity, "not_pph");
  assert.equal(evaluatePph({ mode: "vaginal", eblMl: 501 }).severity, "pph");
});
test("ПРК: кесарево порог 1000; 1001 → тяжёлое", () => {
  assert.equal(evaluatePph({ mode: "cesarean", eblMl: 1000 }).severity, "not_pph");
  assert.equal(evaluatePph({ mode: "cesarean", eblMl: 1001 }).severity, "severe");
  assert.equal(evaluatePph({ mode: "vaginal", eblMl: 1001 }).severity, "severe");
});
test("ПРК: 1500 → массивное + протокол", () => {
  const r = evaluatePph({ mode: "vaginal", eblMl: 1500 });
  assert.equal(r.severity, "massive");
  assert.equal(r.massiveProtocol, true);
  assert.ok(r.steps.some((s) => s.includes("ПРОТОКОЛ МАССИВНОГО")));
});
test("ПРК: шоковый индекс ≥0.9 → флаг", () => {
  const r = evaluatePph({ mode: "vaginal", eblMl: 600, hr: 120, sbp: 100 });
  assert.equal(r.shockIndex, 1.2);
  assert.equal(r.siFlag, true);
  const ok = evaluatePph({ mode: "vaginal", eblMl: 600, hr: 80, sbp: 110 });
  assert.equal(ok.siFlag, false);
});
test("ПРК: риск-факторы → банды низкий/умеренный/высокий", () => {
  const low = evaluatePph({ mode: "vaginal", eblMl: 300, riskFactors: {} });
  assert.equal(low.riskBand, "низкий");
  const mid = evaluatePph({ mode: "vaginal", eblMl: 300, riskFactors: { macrosomia: true } });
  assert.equal(mid.riskBand, "умеренный");
  const high = evaluatePph({
    mode: "vaginal",
    eblMl: 300,
    riskFactors: { macrosomia: true, polyhydramnios: true, anemia: true },
  });
  assert.equal(high.riskBand, "высокий");
  assert.ok(high.riskFactors.length === 3);
});

// ---------- Лабораторные индексы ----------
test("HOMA-IR: 12×5/22.5 ≈ 2.67 норма; 20×5/22.5 ≈ 4.44 ИР", () => {
  assert.equal(homaIr(12, 5).value, 2.67);
  assert.equal(homaIr(12, 5).band, "норма");
  assert.equal(homaIr(20, 5).value, 4.44);
  assert.equal(homaIr(20, 5).band, "инсулинорезистентность вероятна");
});
test("FAI: 2.25/50×100 = 4.5 → гиперандрогения вероятна", () => {
  const r = fai(2.25, 50);
  assert.equal(r.value, 4.5);
  assert.equal(r.band, "гиперандрогения вероятна");
});
test("Cockcroft-Gault: 40 лет, 70 кг, креатинин 1.0 мг/дл, мужчина → ≈97.2 мл/мин", () => {
  const r = cockroftGault({ age: 40, weightKg: 70, scrMgDl: 1.0 });
  assert.ok(Math.abs(r.clCrMlMin - 97.2) < 0.5);
  assert.ok(r.band.includes("≥60"));
});
test("Cockcroft-Gault: пересчёт мкмоль/л (88.4) даёт тот же результат", () => {
  const r = cockroftGault({ age: 40, weightKg: 70, scrUmolL: 88.4 });
  assert.ok(Math.abs(r.clCrMlMin - 97.2) < 0.5);
});
test("CKD-EPI 2021: 45 лет, женщина, Scr 0.9 → СКФ ≈80 (G2)", () => {
  const r = ckdepi2021({ age: 45, female: true, scrMgDl: 0.9 });
  assert.ok(Math.abs(r.eGfrMlMin173 - 80) <= 2);
  assert.equal(r.stage, "G2");
});

// ---------- ROMA ----------
test("ROMA: пременопауза HE4 70 / CA125 35 → ≈10.0%, низкий", () => {
  const r = romaIndex({ ca125Uml: 35, he4PmolL: 70, premenopausal: true });
  assert.ok(Math.abs(r.romaPercent - 10.0) < 0.5);
  assert.equal(r.cutoffPercent, 11.4);
  assert.equal(r.band, "низкий риск");
});
test("ROMA: постменопауза HE4 70 / CA125 35 → ≈13.6%, ниже порога 29.9", () => {
  const r = romaIndex({ ca125Uml: 35, he4PmolL: 70, premenopausal: false });
  assert.ok(Math.abs(r.romaPercent - 13.6) < 0.6);
  assert.equal(r.cutoffPercent, 29.9);
  assert.equal(r.band, "низкий риск");
});
test("ROMA: постменопауза HE4 150 / CA125 100 → ≈43%, высокий", () => {
  const r = romaIndex({ ca125Uml: 100, he4PmolL: 150, premenopausal: false });
  assert.ok(Math.abs(r.romaPercent - 43) < 1.5);
  assert.equal(r.band, "высокий риск");
});

// ---------- Пак знаний ----------
test("calc2Pack: 7 чанков, атрибуция и дисклеймер заполнены", () => {
  const pack = calc2Pack();
  assert.equal(pack.id, "calc2-pack");
  assert.equal(pack.chunks.length, 7);
  for (const c of pack.chunks) {
    assert.ok(c.id && c.topic && c.text.length > 40);
    assert.ok(c.citation.organization && c.citation.document && c.citation.year > 2000);
    assert.ok(c.text.includes("решение за врачом"));
  }
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { DRUG_CATEGORIES, DRUG_CATEGORY_ASSIGNMENT_NOTE } from "./categories";
import { searchGrls, type GrlsIndex } from "./grls-search";
import { checkDrugInteractions, NO_INTERACTION_SOURCE_MESSAGE } from "./interactions";
import { answerPharmacist, resolvePharmacistCertificates } from "./pharmacist";
import {
  PILOT_ATC_CHAPTERS,
  PILOT_DISCLAIMER,
  PILOT_MONOGRAPHS,
  PILOT_QUOTE_PREFIX,
  pilotMonographsByChapter,
  searchPilotMonographs,
} from "./pilot-monographs";

const index = JSON.parse(readFileSync(new URL("./grls-index.json", import.meta.url), "utf8")) as GrlsIndex;
const today = "2026-12-04";

describe("pilot monographs", () => {
  it("loads the 20 spreadsheet rows and keeps the written strings", () => {
    assert.equal(PILOT_MONOGRAPHS.length, 20);
    assert.equal(new Set(PILOT_MONOGRAPHS.map((row) => row.tradeName)).size, 20);
    const paracetamol = PILOT_MONOGRAPHS.find((row) => row.tradeName === "Парацетамол");
    assert.equal(paracetamol?.dosageAndAdministration, "Взрослым: 500-1000 мг каждые 4-6 ч, макс. 4000 мг/сут. Детям по весу 10-15 мг/кг каждые 4-6 ч");
    assert.equal(paracetamol?.atcAsWritten, "N02BE01");
    const noted = PILOT_MONOGRAPHS.filter((row) => row.reviewNote);
    assert.equal(noted.length, 7);
    assert.match(PILOT_DISCLAIMER, /не текст инструкции ГРЛС/);
    const chapters = pilotMonographsByChapter();
    assert.equal(chapters.reduce((sum, group) => sum + group.rows.length, 0), 20);
    assert.ok(chapters.every((group) => group.title === PILOT_ATC_CHAPTERS[group.letter]));
    assert.equal(DRUG_CATEGORIES.length, 12);
    assert.match(DRUG_CATEGORY_ASSIGNMENT_NOTE, /Автоматическая разметка не выполняется/);
  });

  it("finds парацетамол, но-шпа and анаферон by trade token or INN", () => {
    assert.equal(searchPilotMonographs("парацетамол")[0]?.tradeName, "Парацетамол");
    assert.equal(searchPilotMonographs("Парацетамол®")[0]?.tradeName, "Парацетамол");
    assert.equal(searchPilotMonographs("но-шпа")[0]?.tradeName, "Но-шпа (Дротаверин)");
    assert.equal(searchPilotMonographs("дротаверин")[0]?.innAsWritten, "Дротаверин");
    assert.equal(searchPilotMonographs("анаферон")[0]?.tradeName, "Эргоферон / Анаферон (интерферон гамма)");
    assert.equal(searchPilotMonographs("анаферона").length, 1);
    assert.equal(searchPilotMonographs("утрожестан").length, 0);
  });

  it("quotes only the pilot dose for парацетамол and does not call it a GRLS instruction", () => {
    const [hit] = searchGrls(index, "парацетамол", { today, limit: 1 });
    assert.ok(hit);
    const result = answerPharmacist({
      question: "Какая доза?",
      hit,
      tradeName: "Парацетамол",
      sourceName: index.source,
      sourceUrl: index.sourceUrl,
      createdAt: index.createdAt,
    });
    assert.equal(result.callModel, false);
    assert.equal(result.usedModel, false);
    assert.match(result.answer, /500-1000 мг/);
    assert.match(result.answer, new RegExp(PILOT_QUOTE_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(result.answer, /Полный текст инструкции в файле отсутствует/);
    assert.doesNotMatch(result.answer, /это инструкция ГРЛС|является инструкцией ГРЛС|согласно инструкции ГРЛС/i);
    assert.doesNotMatch(result.answer, /Доза: в локальной выгрузке этого поля нет/);
    assert.equal(result.answer.includes("Болевой синдром"), false);
  });

  it("shows the table code and the review note without substituting a WHO code", () => {
    const result = answerPharmacist({
      question: "Верный ли код АТХ?",
      hit: null,
      tradeName: "Эналаприл",
      sourceName: index.source,
      sourceUrl: index.sourceUrl,
      createdAt: index.createdAt,
    });
    assert.match(result.answer, /У эналаприла в рубрикаторе ВОЗ код C09AA02/);
    assert.match(result.answer, /код АТХ в таблице — C09CA02/);
    assert.doesNotMatch(result.answer, /код АТХ в таблице — C09AA02/);
    assert.equal(result.callModel, false);
  });

  it("keeps the anaferon review note on a dose answer", () => {
    const result = answerPharmacist({
      question: "Какая доза?",
      hit: null,
      tradeName: "Анаферон",
      sourceName: index.source,
      sourceUrl: index.sourceUrl,
      createdAt: index.createdAt,
    });
    assert.match(result.answer, /Анаферон и Эргоферон не являются препаратами интерферона гамма/);
    assert.match(result.answer, /Предупреждение по строке таблицы/);
    assert.equal(result.callModel, false);
  });

  it("keeps the old dose refusal for утрожестан", () => {
    const resolved = resolvePharmacistCertificates(index, { tradeName: "Утрожестан", today });
    const result = answerPharmacist({
      question: "Какая доза?",
      hit: resolved.hit,
      candidates: resolved.candidates,
      tradeName: "Утрожестан",
      sourceName: index.source,
      sourceUrl: index.sourceUrl,
      createdAt: index.createdAt,
    });
    assert.equal(result.callModel, false);
    assert.equal(result.usedModel, false);
    assert.match(result.answer, /Доза: в локальной выгрузке этого поля нет, значение не угадывается/);
    assert.doesNotMatch(result.answer, /В пилотной таблице/);
    assert.doesNotMatch(result.answer, /\d+\s*мг/);
  });

  it("quotes a pregnancy sentence from the table and does not add a pregnancy field", () => {
    const result = answerPharmacist({
      question: "Можно ли при беременности?",
      hit: null,
      tradeName: "Ибупрофен",
      sourceName: index.source,
      sourceUrl: index.sourceUrl,
      createdAt: index.createdAt,
    });
    assert.match(result.answer, /III триместр беременности/);
    assert.match(result.answer, /отдельного поля о беременности нет/);
    assert.doesNotMatch(result.answer, /можно при беременности|нельзя при беременности/);
    assert.doesNotMatch(result.answer, /Беременность: в локальной выгрузке/);
    assert.equal(result.callModel, false);
  });

  it("shows each pilot interaction sentence and still refuses a compatibility verdict", () => {
    const result = checkDrugInteractions(index, ["парацетамол", "ибупрофен"], { today });
    assert.equal(result.status, "no_interaction_source");
    assert.equal(result.message, NO_INTERACTION_SOURCE_MESSAGE);
    assert.equal(result.pilotPhrases.length, 2);
    assert.match(result.pilotPhrases[0]?.sentence ?? "", /гепатотоксич/);
    assert.match(result.pilotPhrases[1]?.sentence ?? "", /антикоагулянт/);
    assert.doesNotMatch(result.pilotPhrases.map((row) => row.sentence).join("\n"), /совместим|несовместим/i);
  });
});

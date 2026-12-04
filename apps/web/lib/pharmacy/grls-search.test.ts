import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { grlsStatus, searchGrls, searchGrlsPartition, type GrlsIndex } from "./grls-search";
import { pharmacyBrainCard, pharmacyPregnancyQuestion } from "./pharmacy-brain";
import { rememberPharmacyQuery } from "./recent-queries";

const index = JSON.parse(readFileSync(new URL("./grls-index.json", import.meta.url), "utf8")) as GrlsIndex;
const today = "2026-12-04";

describe("GRLS open extract", () => {
  it("keeps the official extract and finds a trade name ahead of longer names", () => {
    assert.equal(index.count, index.items.length);
    assert.ok(index.count > 30000);
    const hits = searchGrls(index, "парацетамол", { today, limit: 5 });
    assert.equal(normalize(hits[0]?.tradeName), "парацетамол");
    assert.equal(hits[0]?.status, "active");
  });

  it("marks an ended certificate as expired and ignores a bare ЛП prefix", () => {
    const expired = searchGrls(index, "ЛП-001330", { today });
    assert.equal(expired[0]?.tradeName, "Диклофенак");
    assert.equal(expired[0]?.status, "expired");
    assert.equal(searchGrls(index, "лп", { today }).length, 0);
    assert.equal(searchGrls(index, "а", { today }).length, 0);
  });

  it("opens an active diclofenac certificate and keeps expired ones apart", () => {
    const part = searchGrlsPartition(index, "диклофенак", { today, activeLimit: 5, otherLimit: 5 });
    assert.ok(part.activeCount > 5);
    assert.equal(part.active.length, 5);
    assert.ok(part.active.every((hit) => hit.status === "active"));
    assert.equal(normalize(part.active[0]?.tradeName), "диклофенак");
    assert.equal(part.other.length, 5);
    assert.ok(part.other.every((hit) => hit.status !== "active"));
    assert.ok(part.otherCount > part.other.length);
  });

  it("gives the brain the certificate it holds and the pregnancy question", () => {
    const [hit] = searchGrls(index, "ЛП-002211", { today, limit: 1 });
    assert.ok(hit);
    const card = pharmacyBrainCard(hit);
    assert.equal(card.registrationNumber, hit.registrationNumber);
    assert.equal(card.pregnancyNote, null);
    assert.ok(card.absentLocally.includes("mechanism"));
    assert.ok(card.absentLocally.includes("administration"));
    assert.match(pharmacyPregnancyQuestion(hit), /беременности/);
    assert.match(pharmacyPregnancyQuestion(hit), new RegExp(hit.registrationNumber.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  });

  it("keeps the five latest drug queries and drops a half-typed prefix", () => {
    const recent = ["Утрожестан", "Ибупрофен", "Магний", "Дюфастон", "Амоксициллин"];
    const next = rememberPharmacyQuery(recent, "диклофенак");
    assert.deepEqual(next, ["диклофенак", "Утрожестан", "Ибупрофен", "Магний", "Дюфастон"]);
    assert.deepEqual(rememberPharmacyQuery(["пара", "Утрожестан"], "парацетамол"), ["парацетамол", "Утрожестан"]);
    assert.deepEqual(rememberPharmacyQuery(["Диклофенак"], "па"), ["Диклофенак"]);
  });

  it("does not treat a dash as an open-ended certificate", () => {
    assert.equal(grlsStatus("-", today).status, "unspecified");
    assert.equal(grlsStatus("22.03.2028", today).status, "active");
    assert.equal(grlsStatus("28.09.2026", today).status, "expired");
  });
});

function normalize(value: string | undefined): string {
  return (value ?? "").toLowerCase().replace(/ё/g, "е");
}

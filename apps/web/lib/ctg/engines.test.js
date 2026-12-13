import assert from "node:assert/strict";
import test from "node:test";
import { analyze } from "./analyze.js";

const normalIntrapartum = {
  examType: "INTRAPARTUM",
  signalAdequate: true,
  baselineBpm: 140,
  baselineUndeterminable: false,
  baselineRiseAtLeast20: false,
  labourStage: "first",
  variabilityBpm: 10,
  sinusoidal: false,
  decelerationType: "none",
  decelerationsRepetitive: false,
  contractionsPer10Min: 3,
  hypertonus: false,
  reducedRestingTime: false,
  accelerationsPresent: true,
};

test("NICE: all white features are a normal trace", () => {
  const report = analyze({ ...normalIntrapartum, protocol: "NICE_NG229" });
  assert.equal(report.status, "READY");
  assert.equal(report.classification, "normal");
  assert.equal(report.features.length, 4);
  assert.ok(report.features.every((item) => item.band === "white"));
});

test("NICE: late decelerations are red and the trace is pathological", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "NICE_NG229",
    decelerationType: "late",
    decelerationsRepetitive: false,
  });
  assert.equal(report.status, "READY");
  assert.equal(report.classification, "pathological");
  assert.equal(report.features.find((item) => item.id === "decelerations").band, "red");
});

test("NICE: two amber features are pathological even without a red feature", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "NICE_NG229",
    baselineBpm: 105,
    variabilityBpm: 3,
    variabilityDurationMin: 40,
  });
  assert.equal(report.classification, "pathological");
  assert.equal(report.features.find((item) => item.id === "baseline").band, "amber");
  assert.equal(report.features.find((item) => item.id === "variability").band, "amber");
});

test("NICE: one amber feature is suspicious", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "NICE_NG229",
    baselineBpm: 105,
  });
  assert.equal(report.classification, "suspicious");
});

test("NICE: variability of 5 bpm stays white", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "NICE_NG229",
    variabilityBpm: 5,
  });
  assert.equal(report.features.find((item) => item.id === "variability").band, "white");
  assert.equal(report.classification, "normal");
});

test("NICE: a 20 bpm baseline rise is red only in active second stage", () => {
  const first = analyze({
    ...normalIntrapartum,
    protocol: "NICE_NG229",
    baselineRiseAtLeast20: true,
    labourStage: "first",
  });
  const second = analyze({
    ...normalIntrapartum,
    protocol: "NICE_NG229",
    baselineRiseAtLeast20: true,
    labourStage: "active_second",
  });
  assert.equal(first.features.find((item) => item.id === "baseline").band, "amber");
  assert.equal(first.classification, "suspicious");
  assert.equal(second.features.find((item) => item.id === "baseline").band, "red");
  assert.equal(second.classification, "pathological");
});

test("NICE: five contractions without reduced rest are not coloured", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "NICE_NG229",
    contractionsPer10Min: 6,
    reducedRestingTime: false,
    hypertonus: false,
  });
  assert.equal(report.status, "NEEDS_REVIEW");
  assert.equal(report.classification, null);
});

test("NICE: missing contraction count does not become a normal trace", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "NICE_NG229",
    contractionsPer10Min: null,
  });
  assert.equal(report.status, "INSUFFICIENT_DATA");
  assert.equal(report.classification, null);
});

test("NICE is rejected for an antenatal recording", () => {
  const report = analyze({
    ...normalIntrapartum,
    examType: "ANTENATAL",
    protocol: "NICE_NG229",
  });
  assert.equal(report.status, "UNAVAILABLE");
  assert.equal(report.classification, null);
  assert.equal(report.protocol, "DAWES_REDMAN");
});

test("FIGO: baseline under 100 is pathological", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "FIGO_CTG_2015",
    baselineBpm: 90,
  });
  assert.equal(report.status, "READY");
  assert.equal(report.classification, "pathological");
});

test("FIGO: tachycardia above 160 for more than 10 minutes is suspicious, not pathological", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "FIGO_CTG_2015",
    baselineBpm: 170,
    baselineDurationMin: 20,
  });
  assert.equal(report.status, "READY");
  assert.equal(report.classification, "suspicious");
});

test("FIGO: repetitive variable decelerations are suspicious", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "FIGO_CTG_2015",
    decelerationType: "variable",
    decelerationsRepetitive: true,
  });
  assert.equal(report.classification, "suspicious");
});

test("FIGO: one prolonged deceleration of 4 minutes is not given a class", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "FIGO_CTG_2015",
    decelerationType: "prolonged",
    prolongedDecelerationMin: 4,
    decelerationsRepetitive: false,
  });
  assert.equal(report.status, "NEEDS_REVIEW");
  assert.equal(report.classification, null);
});

test("FIGO: one prolonged deceleration longer than 5 minutes is pathological", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "FIGO_CTG_2015",
    decelerationType: "prolonged",
    prolongedDecelerationMin: 6,
    decelerationsRepetitive: false,
  });
  assert.equal(report.classification, "pathological");
});

test("ACOG: moderate variability and no late or variable decelerations are category I", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "ACOG_CPG_10",
    variabilityBpm: 10,
  });
  assert.equal(report.status, "READY");
  assert.equal(report.classification, "I");
});

test("ACOG: variability of 5 bpm is minimal and the trace is category II", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "ACOG_CPG_10",
    variabilityBpm: 5,
  });
  assert.equal(report.classification, "II");
  assert.match(report.explanations.join(" "), /минимальн/i);
});

test("ACOG: absent variability with recurrent late decelerations is category III", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "ACOG_CPG_10",
    variabilityBpm: 0,
    decelerationType: "late",
    decelerationsRepetitive: true,
  });
  assert.equal(report.classification, "III");
});

test("ACOG: recurrent late decelerations with moderate variability stay category II", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "ACOG_CPG_10",
    variabilityBpm: 10,
    decelerationType: "late",
    decelerationsRepetitive: true,
  });
  assert.equal(report.classification, "II");
});

test("ACOG: tachycardia with an otherwise category I trace is category II", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "ACOG_CPG_10",
    baselineBpm: 170,
  });
  assert.equal(report.classification, "II");
});

test("Dawes-Redman is rejected in labour", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "DAWES_REDMAN",
  });
  assert.equal(report.status, "REJECTED");
  assert.equal(report.classification, null);
});

test("poor signal never receives a class", () => {
  const report = analyze({
    ...normalIntrapartum,
    protocol: "NICE_NG229",
    signalAdequate: false,
  });
  assert.equal(report.status, "INSUFFICIENT_DATA");
  assert.equal(report.classification, null);
});

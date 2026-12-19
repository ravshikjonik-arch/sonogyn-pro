import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getOradsResultTeachingCard } from "../education/resultTeachingCard";
import type { OradsTreeResult } from "../src/types";

function result(categoryNumber: OradsTreeResult["categoryNumber"]): OradsTreeResult {
  return {
    category: `O-RADS ${categoryNumber}` as OradsTreeResult["category"],
    categoryNumber,
    riskPercent: "",
    managementKey: "",
    colorCode: "emerald",
  };
}

describe("getOradsResultTeachingCard", () => {
  it("returns the hemorrhagic card after the doctor chooses that classic type", () => {
    const card = getOradsResultTeachingCard(
      [
        { nodeId: "step3_unilocular_classic", optionId: "classic" },
        { nodeId: "step3_classic_type", optionId: "hemorrhagic" },
        { nodeId: "step3_classic_size", optionId: "lt10" },
      ],
      result(2),
    );
    assert.equal(card?.id, "hemorrhagic-cyst");
    assert.equal(card?.title, "Геморрагическая киста яичника");
  });

  it("keeps the hemorrhagic card when size raises the category to O-RADS 3", () => {
    const card = getOradsResultTeachingCard(
      [
        { nodeId: "step3_classic_type", optionId: "hemorrhagic" },
        { nodeId: "step3_classic_size", optionId: "ge10" },
      ],
      result(3),
    );
    assert.equal(card?.id, "hemorrhagic-cyst");
    assert.equal(card?.typicalCategory, 2);
  });

  it("returns paraovarian and peritoneal cards from the extraovarian choice", () => {
    assert.equal(
      getOradsResultTeachingCard([{ nodeId: "step1_extraovarian", optionId: "paraovarian" }], result(2))?.id,
      "paraovarian-cyst",
    );
    assert.equal(
      getOradsResultTeachingCard([{ nodeId: "step1_extraovarian", optionId: "peritoneal_inclusion" }], result(2))?.id,
      "peritoneal-inclusion",
    );
  });

  it("does not invent a mucinous or hydrosalpinx card", () => {
    assert.equal(
      getOradsResultTeachingCard([{ nodeId: "step1_extraovarian", optionId: "hydrosalpinx" }], result(2)),
      null,
    );
    assert.equal(
      getOradsResultTeachingCard(
        [
          { nodeId: "step3_locularity", optionId: "multilocular" },
          { nodeId: "step3_multilocular_wall", optionId: "smooth" },
          { nodeId: "step3_multilocular_solid_gate", optionId: "no_solid" },
          { nodeId: "step3_multilocular_size", optionId: "ge10_cs_lt4" },
        ],
        result(4),
      ),
      null,
    );
  });

  it("returns the corpus luteum card after that physiologic type is chosen", () => {
    const card = getOradsResultTeachingCard(
      [
        { nodeId: "step2_lesion_class", optionId: "physiological" },
        { nodeId: "step2_physiological_type", optionId: "corpus_luteum" },
        { nodeId: "step2_physiological_size", optionId: "le3cm" },
      ],
      result(1),
    );
    assert.equal(card?.id, "corpus-luteum");
  });

  it("does not show the apoplexy card from an ascites answer", () => {
    const card = getOradsResultTeachingCard(
      [{ nodeId: "step_modifier_ascites", optionId: "ascites" }],
      result(5),
    );
    assert.notEqual(card?.id, "ovarian-apoplexy");
  });

  it("shows the free-fluid card only for multilocular ascites upgraded to O-RADS 5", () => {
    const card = getOradsResultTeachingCard(
      [
        { nodeId: "step3_locularity", optionId: "multilocular" },
        { nodeId: "step3_multilocular_wall", optionId: "smooth" },
        { nodeId: "step3_multilocular_solid_gate", optionId: "no_solid" },
        { nodeId: "step3_multilocular_size", optionId: "lt10" },
        { nodeId: "step_modifier_ascites", optionId: "ascites" },
      ],
      result(5),
    );
    assert.equal(card?.id, "multilocular-free-fluid");
  });
});

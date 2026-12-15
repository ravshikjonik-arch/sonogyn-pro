import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getCalculatorGuidelineSources } from "./calculator-guideline-sources";
import { CLINICAL_REGISTRY, getClinicalRegistryEntry } from "./clinical-registry";

describe("clinical registry 2026-12-15", () => {
  it("fetal weight links to the two Hadlock papers and not to itself", () => {
    const links = getCalculatorGuidelineSources("fetal-weight");
    const hrefs = links.map((item) => item.href).filter(Boolean);
    assert.ok(hrefs.some((href) => href?.includes("3881966")));
    assert.ok(hrefs.some((href) => href?.includes("6691115")));
    assert.equal(hrefs.some((href) => href === "https://pubmed.ncbi.nlm.nih.gov/"), false);
    assert.equal(
      hrefs.some((href) => href?.includes("sonogyn-pro.ru/tools/calc/ob/fetal-weight")),
      false,
    );
    assert.match(links.map((item) => item.note ?? "").join(" "), /ТРЕБУЕТ ПРОВЕРКИ/);
  });

  it("BI-RADS label stays on the 2013 atlas", () => {
    const [source] = getCalculatorGuidelineSources("bi-rads");
    assert.match(source?.label ?? "", /2013/);
    assert.match(source?.label ?? "", /2025/);
    assert.equal(getClinicalRegistryEntry("bi-rads")?.status, "edition_lag");
  });

  it("CRL link is Robinson 1975, not the fluoroquinolone PMID", () => {
    const links = getCalculatorGuidelineSources("ga-crl");
    const hrefs = links.map((item) => item.href ?? "");
    assert.ok(hrefs.some((href) => href.includes("1182090")));
    assert.equal(hrefs.some((href) => href.includes("11869252")), false);
    assert.match(links.map((item) => item.note ?? "").join(" "), /1\.037/);
  });

  it("does not mark any module as reviewed by a physician", () => {
    assert.ok(CLINICAL_REGISTRY.every((entry) => entry.reviewedBy === "не назначалось"));
    assert.equal(getClinicalRegistryEntry("o-rads")?.versionInProduct, "v2022");
    assert.match(getClinicalRegistryEntry("o-rads")?.change ?? "", /трёх размеров/);
    assert.equal(getClinicalRegistryEntry("who-mec")?.status, "edition_lag");
    assert.equal(getClinicalRegistryEntry("fetal-weight-rudakov")?.primarySource.href, undefined);
  });
});

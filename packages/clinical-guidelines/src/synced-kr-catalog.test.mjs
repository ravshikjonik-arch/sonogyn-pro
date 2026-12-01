import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const dir = dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(readFileSync(join(dir, "catalog/synced-kr-mz-rf.json"), "utf8"));
const meta = JSON.parse(readFileSync(join(dir, "catalog/synced-kr-mz-rf.meta.json"), "utf8"));

describe("synced KR catalog", () => {
  it("full scope has hundreds of KR with official URLs", () => {
    assert.equal(meta.scope, "full");
    assert.ok(catalog.length >= 550, `expected ≥550, got ${catalog.length}`);
    assert.equal(meta.total, catalog.length);
    const sample = catalog[0];
    assert.match(sample.officialUrl ?? "", /cr\.minzdrav\.gov\.ru/);
  });
});
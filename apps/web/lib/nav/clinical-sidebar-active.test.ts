import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { clinicalSidebarItemActive } from "./clinical-sidebar-active";

const hrefs = ["/tools/pharmacy", "/tools/refs", "/tools/refs/guidelines", "/tools/calc", "/tools/calc/ob", "/tools", "/cases", "/ai/workspace"];

describe("clinical sidebar active item", () => {
  it("highlights the pharmacy item only on the pharmacy pages", () => {
    assert.equal(clinicalSidebarItemActive("/tools/pharmacy", "/tools/pharmacy", hrefs), true);
    assert.equal(clinicalSidebarItemActive("/tools/pharmacy", "/tools", hrefs), false);
    assert.equal(clinicalSidebarItemActive("/tools/pharmacy/pharmacist", "/tools/pharmacy", hrefs), true);
    assert.equal(clinicalSidebarItemActive("/tools/pharmacy/pharmacist", "/tools", hrefs), false);
    assert.equal(clinicalSidebarItemActive("/tools", "/tools", hrefs), true);
    assert.equal(clinicalSidebarItemActive("/tools", "/tools/pharmacy", hrefs), false);
  });

  it("highlights the lymph-node worksheet without also highlighting every tool", () => {
    const withLymph = [...hrefs, "/tools/lymph-node"];
    assert.equal(clinicalSidebarItemActive("/tools/lymph-node", "/tools/lymph-node", withLymph), true);
    assert.equal(clinicalSidebarItemActive("/tools/lymph-node", "/tools", withLymph), false);
    assert.equal(clinicalSidebarItemActive("/tools", "/tools/lymph-node", withLymph), false);
  });

  it("keeps the longer calculator href and the special workspace and chat matches", () => {
    assert.equal(clinicalSidebarItemActive("/tools/calc/ob", "/tools/calc/ob", hrefs), true);
    assert.equal(clinicalSidebarItemActive("/tools/calc/ob", "/tools/calc", hrefs), false);
    assert.equal(clinicalSidebarItemActive("/tools/calc/ob", "/tools", hrefs), false);
    assert.equal(clinicalSidebarItemActive("/tools/refs/guidelines", "/tools/refs/guidelines", hrefs), true);
    assert.equal(clinicalSidebarItemActive("/tools/refs/guidelines", "/tools/refs", hrefs), false);
    assert.equal(clinicalSidebarItemActive("/community", "/cases", hrefs), true);
    assert.equal(clinicalSidebarItemActive("/workspace", "/ai/workspace", hrefs), true);
  });
});

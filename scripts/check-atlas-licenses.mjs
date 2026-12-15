#!/usr/bin/env node
/**
 * Block non-commercial anatomy assets from the tree.
 * Rules live in docs/ATLAS_MANIFEST.md section 6.
 * Markdown and docs/ are not scanned: they name the banned files on purpose.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const RULES = [
  { name: "inner ear", re: /inner[-_\s.]*ear/i },
  { name: "cranial nerve foramina", re: /cranial[-_\s.]*nerve[-_\s.]*foramina/i },
  { name: "Lissie kidney", re: /kidney[-_\s.]*lissie|lissie[-_\s.]*(?:cowley|kidney)/i },
  { name: "Dundee", re: /dundee/i },
  { name: "CC BY-NC", re: /cc[-_\s.]*by[-_\s.]*nc|(?:^|[^a-z])by[-_\s.]*nc(?:[^a-z]|$)|non[-_\s.]*commercial/i },
];

export function bannedReason(file) {
  for (const rule of RULES) {
    if (rule.re.test(file)) return rule.name;
  }
  return null;
}

export function isScannedPath(file) {
  if (file.startsWith("docs/")) return false;
  if (file.endsWith(".md")) return false;
  if (file === "scripts/check-atlas-licenses.mjs") return false;
  return true;
}

function selfTest() {
  assert.equal(bannedReason("models/inner_ear.glb"), "inner ear");
  assert.equal(bannedReason("models/Inner-Ear.stl"), "inner ear");
  assert.equal(bannedReason("assets/cranial-nerve-foramina.obj"), "cranial nerve foramina");
  assert.equal(bannedReason("assets/kidney-Lissie.glb"), "Lissie kidney");
  assert.equal(bannedReason("vendor/dundee/ear.obj"), "Dundee");
  assert.equal(bannedReason("models/CC-BY-NC-kidney.glb"), "CC BY-NC");
  assert.equal(bannedReason("models/non-commercial-note.fbx"), "CC BY-NC");
  assert.equal(bannedReason("models/01_skeletal/pelvis.glb"), null);
  assert.equal(bannedReason("models/08_visceral/uterus.glb"), null);
  assert.equal(isScannedPath("docs/ATLAS_MANIFEST.md"), false);
  assert.equal(isScannedPath("README.md"), false);
}

function trackedFiles() {
  const out = execFileSync("git", ["ls-files", "-z"], { encoding: "buffer" });
  return out.toString("utf8").split("\0").filter(Boolean);
}

selfTest();

const hits = [];
let scanned = 0;
for (const file of trackedFiles()) {
  if (!isScannedPath(file)) continue;
  scanned += 1;
  const reason = bannedReason(file);
  if (reason) hits.push(`${file} (${reason})`);
}

if (hits.length > 0) {
  console.error("Запрещённые NC-файлы анатомии (docs/ATLAS_MANIFEST.md):\n" + hits.join("\n"));
  process.exit(1);
}

console.log(`atlas license check ok (${scanned} paths)`);

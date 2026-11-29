#!/usr/bin/env node
/**
 * Сравнение _transfer/files-final с рабочим деревом.
 * Usage: node scripts/compare-transfer-bundle.mjs [bundleRoot]
 */
import { createHash } from "node:crypto";
import { readFileSync, existsSync, readdirSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, relative } from "node:path";

const repo = process.cwd();
const bundleRoot = process.argv[2] || join(repo, ".tmp-zip-review/_transfer/files-final");

const PROTECT = new Set([
  "apps/web/app/api/ai/brain/route.ts",
  "apps/web/components/clinical-assistant/ClinicalBrainClient.tsx",
  "apps/web/lib/edge/brain-server.ts",
  "apps/web/lib/ai/clinical-copilot/orchestrator.ts",
  "apps/web/lib/ai/clinical-copilot/registry-hints.ts",
  "apps/web/lib/ai/clinical-copilot/orchestrator.test.ts",
  "apps/web/tests/e2e/clinical-brain-smoke.spec.ts",
  "scripts/brain-assistant-verify.mjs",
  "packages/medical-calculations/src/clinicalBrain.ts",
]);

function sha(p) {
  return createHash("sha256").update(readFileSync(p)).digest("hex").slice(0, 12);
}

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
}

if (!existsSync(bundleRoot)) {
  console.error("Bundle not found:", bundleRoot);
  process.exit(1);
}

const files = walk(bundleRoot);
const rows = { identical: [], differ: [], onlyBundle: [], protectedDiff: [] };

for (const bf of files) {
  const rel = relative(bundleRoot, bf).replaceAll("\\", "/");
  const wf = join(repo, rel);
  if (!existsSync(wf)) {
    rows.onlyBundle.push(rel);
    continue;
  }
  const hb = sha(bf);
  const hw = sha(wf);
  if (hb === hw) rows.identical.push(rel);
  else if (PROTECT.has(rel)) rows.protectedDiff.push(rel);
  else rows.differ.push(rel);
}

console.log("# Transfer bundle vs repo\n");
console.log("| Метрика | Кол-во |");
console.log("|---------|--------|");
console.log(`| Файлов в bundle | ${files.length} |`);
console.log(`| Идентичны (sha) | ${rows.identical.length} |`);
console.log(`| Отличаются (можно смотреть) | ${rows.differ.length} |`);
console.log(`| Отличаются (PROTECT — не копировать) | ${rows.protectedDiff.length} |`);
console.log(`| Только в bundle (нет в repo) | ${rows.onlyBundle.length} |`);

if (rows.onlyBundle.length) {
  console.log("\n## Только в bundle (кандидаты на добавление)\n");
  for (const r of rows.onlyBundle) console.log("-", r);
}

if (rows.differ.length) {
  console.log("\n## Отличаются (не PROTECT)\n");
  for (const r of rows.differ.slice(0, 40)) console.log("-", r);
  if (rows.differ.length > 40) console.log(`- … ещё ${rows.differ.length - 40}`);
}

if (rows.protectedDiff.length) {
  console.log("\n## PROTECT — в архиве старее main (skip)\n");
  for (const r of rows.protectedDiff) console.log("-", r);
}

const reportPath = join(repo, "docs/operations/TRANSFER_IMPORT_REPORT.md");
const md = [];
md.push("# Импорт sonogyn-pro-changes-3.zip (дифференциальный)\n");
md.push(`Сгенерировано: ${new Date().toISOString()}\n`);
md.push("| Статус | Кол-во |");
md.push("|--------|--------|");
md.push(`| Идентичны main | ${rows.identical.length} |`);
md.push(`| Отличаются (main новее / merge вручную) | ${rows.differ.length} |`);
md.push(`| **PROTECT** (Clinical Copilot — не трогать) | ${rows.protectedDiff.length} |`);
md.push(`| **Импортировано из zip** (не было в main) | см. коммит |`);
md.push("\n## PROTECT\n");
for (const r of rows.protectedDiff) md.push(`- \`${r}\``);
md.push("\n## Идентичны (уже в main)\n");
for (const r of rows.identical) md.push(`- \`${r}\``);
md.push("\n## Отличаются (не перезаписывали)\n");
for (const r of rows.differ) md.push(`- \`${r}\``);

mkdirSync(join(repo, "docs/operations"), { recursive: true });
writeFileSync(reportPath, md.join("\n") + "\n");
console.log("\nWrote", reportPath);
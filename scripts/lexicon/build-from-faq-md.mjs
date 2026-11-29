#!/usr/bin/env node
/**
 * Пересборка ultrasound-lexicon.json из FAQ (docs/education/UNIFIED_LEXICON_FAQ.md).
 * Usage: node scripts/lexicon/build-from-faq-md.mjs [path-to-md]
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "../..");
const mdPath = process.argv[2] || path.join(root, "docs/education/UNIFIED_LEXICON_FAQ.md");
const outPath = path.join(root, "packages/knowledge-bus/src/lexicon/ultrasound-lexicon.json");

const md = fs.readFileSync(mdPath, "utf-8");
const sections = md.split(/\n## /).slice(1);
const systemsMap = [
  ["I.", "common"], ["II.", "iota"], ["III.", "ieta"], ["IV.", "musa"], ["V.", "orads"],
  ["VI.", "pelvis"], ["VII.", "protocol"], ["VIII.", "traps"], ["IX.", "conclusion"],
  ["X.", "education"], ["XI.", "integration"],
];
const nmap = {
  iota: "adnexa", orads: "adnexa", ieta: "uterus", musa: "uterus", pelvis: "uterus",
  protocol: "uterus", traps: "adnexa", common: "adnexa", conclusion: "other", education: "other", integration: "other",
};
const orgMap = {
  iota: "IOTA", ieta: "IETA", musa: "MUSA", orads: "ACR O-RADS", pelvis: "ISUOG/MUSA/IETA",
  protocol: "МЗ РФ", traps: "SonoGyn", common: "SonoGyn",
};

const entries = [];
for (const block of sections) {
  const title = block.split("\n", 1)[0].trim();
  const body = block.includes("\n") ? block.slice(block.indexOf("\n") + 1) : "";
  let sys = "common";
  for (const [prefix, sid] of systemsMap) {
    if (title.startsWith(prefix)) {
      sys = sid;
      break;
    }
  }
  const group = title.split(":", 1).slice(-1)[0].trim().slice(0, 80);
  const re = /\*\*([^*]+)\*\*\s*([^\n*]+)/g;
  let m;
  while ((m = re.exec(body))) {
    const term = m[1].trim();
    const defn = m[2].trim().replace(/\s+/g, " ");
    if (term.length > 120 || defn.length < 15 || term.startsWith("SonoGyn")) continue;
    const h = crypto.createHash("md5").update(`${sys}:${term}`).digest("hex").slice(0, 10);
    entries.push({
      id: `lex-${sys}-${h}`,
      system: sys,
      group,
      termRu: term,
      definition: defn.slice(0, 900),
      nosology: [nmap[sys] ?? "other"],
      citation: {
        organization: orgMap[sys] ?? "SonoGyn",
        document: "Единый лексикон v1.1",
        year: 2026,
        status: "учебный пересказ платформы",
      },
    });
  }
}

const payload = {
  version: "1.1.0",
  disclaimer: "Справочно. Категорию и диагноз определяет врач.",
  systems: [...new Set(entries.map((e) => e.system))].sort(),
  entries,
};
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(payload, null, 1), "utf-8");
console.log(`Wrote ${entries.length} entries → ${outPath}`);
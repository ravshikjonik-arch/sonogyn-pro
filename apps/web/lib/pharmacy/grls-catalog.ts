import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { GrlsIndex } from "./grls-search";

let catalog: GrlsIndex | null = null;

export function loadGrlsCatalog(): GrlsIndex {
  if (catalog) return catalog;
  const candidates = [
    join(process.cwd(), "lib/pharmacy/grls-index.json"),
    join(process.cwd(), "apps/web/lib/pharmacy/grls-index.json"),
  ];
  const path = candidates.find((candidate) => existsSync(candidate));
  if (!path) throw new Error("GRLS index is missing");
  catalog = JSON.parse(readFileSync(path, "utf8")) as GrlsIndex;
  return catalog;
}

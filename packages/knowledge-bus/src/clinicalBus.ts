/**
 * Единая сборка «ядра» KnowledgeBus для клинического мозга (web + API).
 * Приватные книги подключаются отдельно (только сервер, bookLoader).
 */
import { KnowledgeBus } from "./bus.js";
import { BUILTIN_PACKS } from "./packs.js";
import { fmfLikeToPack, type KnowledgeChunk } from "./types.js";

export type { KnowledgeCitation, KnowledgeChunk, KnowledgePack } from "./types.js";

/** FMF + встроенные нозологические паки (без приватных книг). */
export function createClinicalKnowledgeBus(fmfChunks: KnowledgeChunk[]): KnowledgeBus {
  const bus = new KnowledgeBus();
  for (const pack of BUILTIN_PACKS) bus.registerPack(pack);
  if (fmfChunks.length > 0) {
    bus.registerPack(fmfLikeToPack("fmf-pack", fmfChunks as never));
  }
  return bus;
}
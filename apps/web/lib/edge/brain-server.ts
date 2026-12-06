/**
 * brain-server.ts — серверная сборка «клинического мозга» для API-маршрута
 * (изменение №8 этап 3: LLM-слой). Клинический мозг и движки живут на сервере
 * вместе с Ollama — PHI не покидает машину врача (server ↔ localhost Ollama).
 * Ollama настраивается env: OLLAMA_URL (по умолчанию http://127.0.0.1:11434),
 * OLLAMA_MODEL (по умолчанию qwen3:4b-instruct-2507-q4_K_M). Нет Ollama → детерминированный мозг.
 */
import {
  buildContract,
  calc2Pack,
  ClinicalBrain,
  listTools,
  runTool,
  STANDARD_DISCLAIMER,
} from "@repo/medical-calculations";
import { createClinicalKnowledgeBus } from "@repo/knowledge-bus/clinicalBus";
import { type KnowledgeBus, type KnowledgePack } from "@repo/knowledge-bus";
import {
  defaultBookPacksDir,
  loadBookPacksFromDir,
  mergeBookPackResults,
} from "@repo/knowledge-bus/bookLoader";
import { FMF_KNOWLEDGE_CHUNKS } from "@repo/evidence-retrieval";
import { LlmClinicalBrain, OllamaProvider } from "@repo/edge-llm";
import type { BrainLike } from "@repo/edge-llm";

import { lexiconKnowledgePacks } from "@repo/knowledge-bus/lexicon";
import { mecPack } from "@repo/contraception-engine";

import { wireClinicalBrainVision } from "@/lib/ai/brain-vision";

type Bundle = {
  brain: ClinicalBrain;
  llmBrain: LlmClinicalBrain;
  provider: OllamaProvider;
  bus: KnowledgeBus;
};

const globalForBrain = globalThis as unknown as {
  __sonogynBrainBundle?: Bundle;
  __sonogynBookPacksPromise?: Promise<number>;
  __sonogynBookPacksLoadedAt?: number;
  __sonogynBookPackIds?: Set<string>;
};

const DEFAULT_BOOK_RELOAD_MS = 5 * 60 * 1000;

function bookPacksReloadMs(): number {
  const raw = Number(process.env.KNOWLEDGE_PACKS_RELOAD_MS);
  return Number.isFinite(raw) && raw >= 30_000 ? raw : DEFAULT_BOOK_RELOAD_MS;
}

async function loadAllBookPacks() {
  const { loadBookPacksFromSupabase } = await import("@/lib/knowledge/book-packs-remote");
  const remote = await loadBookPacksFromSupabase();
  const local = await loadBookPacksFromDir(defaultBookPacksDir() ?? "__none__");
  return mergeBookPackResults(remote, local);
}

function registerBookPacks(bus: KnowledgeBus, packs: KnowledgePack[]) {
  for (const pack of packs) bus.registerPack(pack);
}

function attachLexiconPacks(bus: KnowledgeBus): number {
  const packs = lexiconKnowledgePacks();
  for (const pack of packs) bus.registerPack(pack);
  return packs.reduce((n, p) => n + p.chunks.length, 0);
}

function build(): Bundle {
  const bus = createClinicalKnowledgeBus(FMF_KNOWLEDGE_CHUNKS as never);
  attachLexiconPacks(bus);
  bus.registerPack(mecPack() as never);
  bus.registerPack(calc2Pack() as never);
  const brain = new ClinicalBrain(bus);
  wireClinicalBrainVision(brain);

  const provider = new OllamaProvider();
  const brainLike: BrainLike = {
    disclaimer: STANDARD_DISCLAIMER,
    handle: (text, session) => brain.handle(text, session as never),
    runTool: (id, slots) => runTool(id, slots),
    buildContract: (outcome, opts) => buildContract(outcome as never, opts as never),
    listTools: () => listTools(),
    searchKnowledge: (query, opts) => bus.search(query, opts),
  };
  const llmBrain = new LlmClinicalBrain(brainLike, provider, { classifyTimeoutMs: 30000 });

  return { brain, llmBrain, provider, bus };
}

async function loadAndRegisterBookPacks(bus: KnowledgeBus): Promise<number> {
  const { packs } = await loadAllBookPacks();
  const nextIds = new Set(packs.map((p) => p.id));
  for (const oldId of globalForBrain.__sonogynBookPackIds ?? []) {
    if (!nextIds.has(oldId)) bus.removePack(oldId);
  }
  registerBookPacks(bus, packs);
  globalForBrain.__sonogynBookPackIds = nextIds;
  return packs.length;
}

/** Дожидается приватных паков книг (remote Storage + локальный каталог). Периодически перечитывает. */
export async function ensureBookPacks(): Promise<number> {
  const bundle = getBrainBundle();
  const now = Date.now();
  const loadedAt = globalForBrain.__sonogynBookPacksLoadedAt ?? 0;
  const stale = now - loadedAt > bookPacksReloadMs();
  if (!globalForBrain.__sonogynBookPacksPromise || stale) {
    globalForBrain.__sonogynBookPacksPromise = loadAndRegisterBookPacks(bundle.bus)
      .then((n) => {
        globalForBrain.__sonogynBookPacksLoadedAt = Date.now();
        return n;
      })
      .catch(() => 0);
  }
  return globalForBrain.__sonogynBookPacksPromise;
}

export function getBrainBundle(): Bundle {
  globalForBrain.__sonogynBrainBundle ??= build();
  return globalForBrain.__sonogynBrainBundle;
}

/** API: один singleton + книги в шине до handle(). */
export async function prepareBrainBundle(): Promise<Bundle> {
  await ensureBookPacks();
  return getBrainBundle();
}
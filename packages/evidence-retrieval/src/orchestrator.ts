import { cochraneAdapter, europePmcAdapter } from "./adapters/europe-pmc.adapter";
import { pubmedAdapter } from "./adapters/pubmed.adapter";
import { semanticScholarAdapter } from "./adapters/semantic-scholar.adapter";
import { krMzRfAdapter } from "./adapters/kr-mz-rf.adapter";
import { staticCorpusAdapter } from "./adapters/static-corpus.adapter";
import { medicalVaultAdapter } from "./adapters/medical-vault.adapter";
import { clinicalTrialsAdapter } from "./adapters/clinical-trials.adapter";
import {
  dailyMedAdapter,
  openFdaAdapter,
} from "./adapters/regulatory.adapter";
import { grlsAdapter } from "./adapters/grls.adapter";
import { openAlexAdapter } from "./adapters/openalex.adapter";
import { doajAdapter } from "./adapters/doaj.adapter";
import { epistemonikosAdapter } from "./adapters/epistemonikos.adapter";
import { roszdravnadzorAdapter } from "./adapters/roszdravnadzor.adapter";
import { emaAdapter, niceAdapter, rfRegulationAdapter, whoAdapter } from "./adapters/external-guidelines.adapter";
import { rcogAdapter } from "./adapters/rcog.adapter";
import { enrichRecordsWithCrossref } from "./adapters/crossref.adapter";
import type { EvidenceAdapter } from "./adapters/types";
import {
  emptyCorpusMessage,
  INTL_EVIDENCE_LAYER_PROVIDERS,
  isLayeredCorpusMode,
  providersForCorpusMode,
  RF_EVIDENCE_LAYER_PROVIDERS,
} from "./corpus-mode";
import { dedupeEvidenceRecords } from "./dedup";
import { createMemoryCacheStore } from "./infra/cache";
import { buildRulesClaims, withClaims } from "./claims";
import { layeredRecords, layeredSummary, orderKrFirst, partitionAnswerRecords, strengthFromLayers } from "./answer-layers";
import { rankEvidenceRecords, evidenceStrengthFromRecords } from "./ranker";
import type {
  AssistantAnswer,
  CacheStore,
  EvidenceCorpusMode,
  EvidenceProviderId,
  EvidenceSearchQuery,
  ProviderSearchResult,
  RetrievalConfig,
  UnifiedSearchResult,
} from "./types";

export const ALL_ADAPTERS: EvidenceAdapter[] = [
  staticCorpusAdapter,
  medicalVaultAdapter,
  krMzRfAdapter,
  pubmedAdapter,
  europePmcAdapter,
  cochraneAdapter,
  openAlexAdapter,
  doajAdapter,
  semanticScholarAdapter,
  clinicalTrialsAdapter,
  epistemonikosAdapter,
  grlsAdapter,
  openFdaAdapter,
  dailyMedAdapter,
  roszdravnadzorAdapter,
  emaAdapter,
  whoAdapter,
  niceAdapter,
  rfRegulationAdapter,
  rcogAdapter,
];

export const DEFAULT_ENABLED_PROVIDERS: EvidenceProviderId[] = [
  "static_corpus",
  "medical_vault",
  "kr_mz_rf",
  "rcog",
  "who",
  "nice",
  "ema",
  "pubmed",
  "europe_pmc",
  "cochrane",
  "openalex",
  "doaj",
  "semantic_scholar",
  "clinical_trials",
  "epistemonikos",
  "grls",
  "roszdravnadzor",
];

function resolveAdapters(
  query: EvidenceSearchQuery,
  config: RetrievalConfig,
): EvidenceAdapter[] {
  const corpusProviders = providersForCorpusMode(query.corpusMode);
  if (corpusProviders?.length) {
    return ALL_ADAPTERS.filter((a) => corpusProviders.includes(a.id));
  }
  const enabled = new Set(config.enabledProviders ?? DEFAULT_ENABLED_PROVIDERS);
  if (query.providers?.length) {
    return ALL_ADAPTERS.filter((a) => query.providers!.includes(a.id));
  }
  return ALL_ADAPTERS.filter((a) => enabled.has(a.id));
}

async function runAdapterWithTimeout(
  adapter: EvidenceAdapter,
  query: EvidenceSearchQuery,
  ctx: { config: RetrievalConfig; cache: CacheStore; signal?: AbortSignal },
): Promise<ProviderSearchResult> {
  const timeoutMs = ctx.config.adapterTimeoutMs ?? 8000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const signal = ctx.signal ? AbortSignal.any([ctx.signal, controller.signal]) : controller.signal;

  try {
    return await adapter.search(query, { ...ctx, signal });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      provider: adapter.id,
      status: message.includes("Abort") ? "timeout" : "error",
      records: [],
      error: message,
      latencyMs: timeoutMs,
    };
  } finally {
    clearTimeout(timer);
  }
}

export type SearchOrchestratorOptions = {
  config?: RetrievalConfig;
  cache?: CacheStore;
  signal?: AbortSignal;
  enrichCrossref?: boolean;
};

async function runAdapterBatch(
  query: EvidenceSearchQuery,
  adapters: EvidenceAdapter[],
  ctx: { config: RetrievalConfig; cache: CacheStore; signal?: AbortSignal },
  timeoutMs: number,
): Promise<ProviderSearchResult[]> {
  const batchCtx = { ...ctx, config: { ...ctx.config, adapterTimeoutMs: timeoutMs } };
  return Promise.all(adapters.map((adapter) => runAdapterWithTimeout(adapter, query, batchCtx)));
}

/** Слой 1: КР/НПА РФ (локальный каталог, быстро). Слой 2: PubMed и международные. */
async function searchEvidenceLayered(
  query: EvidenceSearchQuery,
  options: SearchOrchestratorOptions,
): Promise<UnifiedSearchResult> {
  const config: RetrievalConfig = {
    adapterTimeoutMs: 8000,
    maxRecordsPerProvider: 12,
    ncbiApiKey: options.config?.ncbiApiKey,
    ncbiBaseUrl: options.config?.ncbiBaseUrl,
    semanticScholarApiKey: options.config?.semanticScholarApiKey,
    crossrefMailto: options.config?.crossrefMailto,
    enabledProviders: options.config?.enabledProviders,
    ...options.config,
  };
  const cache = options.cache ?? createMemoryCacheStore();
  const ctx = { config, cache, signal: options.signal };

  const rfSet = new Set(RF_EVIDENCE_LAYER_PROVIDERS);
  const intlSet = new Set(INTL_EVIDENCE_LAYER_PROVIDERS);
  const rfAdapters = ALL_ADAPTERS.filter((a) => rfSet.has(a.id));
  const intlAdapters = ALL_ADAPTERS.filter((a) => intlSet.has(a.id));

  const [rfSettled, intlSettled] = await Promise.all([
    runAdapterBatch(query, rfAdapters, ctx, 6000),
    runAdapterBatch(query, intlAdapters, ctx, 9000),
  ]);
  const settled = [...rfSettled, ...intlSettled];

  let allRecords = settled.flatMap((r) => r.records);
  const totalBeforeDedup = allRecords.length;

  if (options.enrichCrossref !== false) {
    allRecords = await enrichRecordsWithCrossref(allRecords, ctx);
  }

  const deduped = dedupeEvidenceRecords(allRecords);
  const ranked = rankEvidenceRecords(deduped, {
    maxAgeYears: query.maxAgeYears,
    preferHighEvidence: query.preferHighEvidence,
    prioritizeRfLayer: true,
  });

  const limit = query.limit ?? 25;
  const merged = layeredRecords(query.query, ranked).slice(0, limit);

  return {
    query: query.query,
    records: merged,
    providers: settled,
    totalBeforeDedup,
    searchedAt: new Date().toISOString(),
  };
}

export async function searchEvidenceUnified(
  query: EvidenceSearchQuery,
  options: SearchOrchestratorOptions = {},
): Promise<UnifiedSearchResult> {
  const corpusMode = query.corpusMode ?? (query.providers?.length ? undefined : "all");
  const resolvedQuery = corpusMode ? { ...query, corpusMode } : query;
  if (isLayeredCorpusMode(resolvedQuery.corpusMode)) {
    return searchEvidenceLayered(resolvedQuery, options);
  }
  query = resolvedQuery;

  const config: RetrievalConfig = {
    adapterTimeoutMs: 8000,
    maxRecordsPerProvider: 12,
    ncbiApiKey: options.config?.ncbiApiKey,
    ncbiBaseUrl: options.config?.ncbiBaseUrl,
    semanticScholarApiKey: options.config?.semanticScholarApiKey,
    crossrefMailto: options.config?.crossrefMailto,
    enabledProviders: options.config?.enabledProviders,
    ...options.config,
  };

  const cache = options.cache ?? createMemoryCacheStore();
  const ctx = { config, cache, signal: options.signal };
  const adapters = resolveAdapters(query, config);

  const settled = await Promise.all(
    adapters.map((adapter) => runAdapterWithTimeout(adapter, query, ctx)),
  );

  let allRecords = settled.flatMap((r) => r.records);
  const totalBeforeDedup = allRecords.length;

  if (options.enrichCrossref !== false) {
    allRecords = await enrichRecordsWithCrossref(allRecords, ctx);
  }

  const deduped = dedupeEvidenceRecords(allRecords);
  const ranked = rankEvidenceRecords(deduped, {
    maxAgeYears: query.maxAgeYears,
    preferHighEvidence: query.preferHighEvidence,
    prioritizeRfLayer: true,
  });

  const limit = query.limit ?? 25;
  return {
    query: query.query,
    records: orderKrFirst(ranked).slice(0, limit),
    providers: settled,
    totalBeforeDedup,
    searchedAt: new Date().toISOString(),
  };
}

const EBM_DISCLAIMER =
  "Справочная информация (CDS). Не заменяет клиническое суждение врача. Проверяйте первоисточники и локальные протоколы.";

/** Rule-based synthesis when LLM is unavailable (web layer may override with OpenRouter). */
export function synthesizeEvidenceAnswer(
  query: string,
  searchResult: UnifiedSearchResult,
  options?: { corpusMode?: EvidenceCorpusMode },
): AssistantAnswer {
  const resolvedMode = options?.corpusMode;
  const parts = resolvedMode === "all" ? partitionAnswerRecords(query, searchResult.records) : null;
  const citations = (parts ? [...parts.kr, ...parts.international] : searchResult.records).slice(0, 12);
  const { strength, gradeLabel } =
    citations.length === 0
      ? { strength: "insufficient" as const, gradeLabel: "Недостаточно данных" }
      : parts
        ? strengthFromLayers(parts.kr, parts.international)
        : evidenceStrengthFromRecords(citations);

  const guidelineRecords = parts ? parts.kr : citations.filter((c) => c.recordType === "guideline" || c.provider === "kr_mz_rf");
  const guidelines = guidelineRecords
    .slice(0, 5)
    .map((c) => ({
      title: c.title,
      url: c.url,
      org: c.provider === "kr_mz_rf" || c.provider === "medical_vault" ? "МЗ РФ" : c.journal || c.provider,
      section: c.section,
    }));

  const topSummaries = citations
    .slice(0, 5)
    .map((c, i) => {
      const section = c.section ? ` · ${c.section}` : "";
      const quote = c.quote ? `\n   «${c.quote}»` : "";
      return `${i + 1}. ${c.title}${c.year ? ` (${c.year})` : ""}${section}${quote}`;
    })
    .join("\n");

  const drugRecords = citations.filter((c) => c.recordType === "drug_label");
  const recommendations: string[] = [];
  const contraindications: string[] = [];

  if (citations.length === 0) {
    // Honest empty: no invented recommendations
  } else if (drugRecords.length > 0) {
    recommendations.push("Сверьте дозировку и показания с официальной инструкцией (FDA/DailyMed).");
    if (drugRecords[0]?.abstract?.toLowerCase().includes("pregnan")) {
      contraindications.push("Проверьте раздел pregnancy/lactation в label — см. цитаты.");
    }
  }

  if (!parts && guidelines.length > 0) {
    recommendations.push(`Приоритет для РФ: действующие КР/НПА (${guidelines.length}) — см. разделы в цитатах.`);
  }

  if (parts) {
    for (const record of parts.kr) {
      if (record.quote) recommendations.push(record.quote);
    }
    if (recommendations.length === 0 && parts.kr.length > 0) {
      recommendations.push("Шаги тактики берите из текста найденной КР Минздрава по ссылке. В карточке нет дословного фрагмента, поэтому его нельзя дописывать из статей.");
    }
  } else if (recommendations.length === 0 && citations.length > 0) {
    recommendations.push("Используйте цитированные источники; приоритет — КР и систематические обзоры.");
  }

  const summary =
    citations.length === 0
      ? emptyCorpusMessage(query, resolvedMode)
      : parts
        ? layeredSummary(parts.kr, parts.international)
        : `По запросу «${query}» найдено ${citations.length} релевантных источников (${gradeLabel}).\n\nКлючевые источники:\n${topSummaries}`;

  const sourcesUsed: AssistantAnswer["sourcesUsed"] = {};
  for (const p of searchResult.providers) {
    sourcesUsed[p.provider] = p.status;
  }

  const base: AssistantAnswer = {
    query,
    summary,
    evidenceStrength: strength,
    gradeLabel,
    recommendations,
    contraindications,
    alternatives: [],
    citations,
    guidelines,
    disclaimers: [EBM_DISCLAIMER],
    sourcesUsed,
    searchedAt: searchResult.searchedAt,
    synthesisMode: "rules",
    corpusMode: resolvedMode,
  };

  return withClaims(base, buildRulesClaims(citations, recommendations));
}

export async function askEvidenceAssistant(
  query: string,
  options: SearchOrchestratorOptions & { limit?: number; corpusMode?: EvidenceCorpusMode } = {},
): Promise<AssistantAnswer> {
  const corpusMode = options.corpusMode ?? "all";
  const searchResult = await searchEvidenceUnified(
    {
      query,
      limit: options.limit ?? 25,
      preferHighEvidence: true,
      maxAgeYears: 10,
      corpusMode,
    },
    options,
  );
  return synthesizeEvidenceAnswer(query, searchResult, { corpusMode });
}

export function getAdapterCatalog(): { id: EvidenceProviderId; label: string }[] {
  return ALL_ADAPTERS.map((a) => ({ id: a.id, label: a.label }));
}

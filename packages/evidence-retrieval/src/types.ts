/** External literature / guideline provider identifier. */
export type EvidenceProviderId =
  | "pubmed"
  | "europe_pmc"
  | "semantic_scholar"
  | "crossref"
  | "cochrane"
  | "clinical_trials"
  | "kr_mz_rf"
  | "static_corpus"
  | "medical_vault"
  | "openfda"
  | "dailymed"
  | "grls"
  | "openalex"
  | "doaj"
  | "epistemonikos"
  | "roszdravnadzor"
  | "who"
  | "nice"
  | "ema"
  | "rf_regulation"
  | "rcog";

/** Hit from pgvector vault RPC (citation-safe snippet only). */
export type MedicalVaultSearchHit = {
  chunkId: string;
  sourceId: string;
  title: string;
  organization?: string;
  year?: number;
  section?: string;
  quote: string;
  url: string;
  score: number;
  pageStart?: number;
  pageEnd?: number;
};

export type EvidenceRecordType =
  | "systematic_review"
  | "meta_analysis"
  | "rct"
  | "cohort"
  | "guideline"
  | "drug_label"
  | "clinical_trial"
  | "consensus"
  | "review"
  | "other";

export type EvidenceLevel = "I" | "II" | "III" | "IV" | "V";

/**
 * Corpus mode for IQDOC-like RF navigation + international shelves.
 * - all: layered search — КР/НПА РФ first, then PubMed & intl (doctor can pick rf_kr only)
 * - rf_kr: clinical recommendations МЗ РФ only
 * - rf_npa: orders / НПА (ДЗМ, МЗ РФ)
 * - rf_all: КР + НПА + protocols (RF shelf group)
 * - rcog: RCOG Green-top cards (UK orient; not КР РФ)
 */
export type EvidenceCorpusMode = "all" | "rf_kr" | "rf_npa" | "rf_all" | "rcog";

/** Unified normalized record from any provider. */
export type EvidenceRecord = {
  id: string;
  provider: EvidenceProviderId;
  sourceId: string;
  recordType: EvidenceRecordType;
  title: string;
  abstract?: string;
  authors?: string[];
  journal?: string;
  year?: number;
  doi?: string;
  pmid?: string;
  url: string;
  evidenceLevel?: EvidenceLevel;
  studyDesign?: string;
  population?: string;
  intervention?: string;
  outcome?: string;
  language?: string;
  isOpenAccess?: boolean;
  retrievedAt: string;
  relevanceScore: number;
  /** Guideline section title (RF КР/НПА). */
  section?: string;
  /** Short quote / bullet from the cited section. */
  quote?: string;
  /** Shelf from @repo/clinical-guidelines when provider is kr_mz_rf. */
  guidelineShelf?: string;
};

/**
 * - cascade_kr_first (default for unrestricted search): guidelines → international → platform
 * - parallel: legacy fan-out of all adapters at once
 */
export type EvidenceRetrievalStrategy = "parallel" | "cascade_kr_first";

export type EvidenceSearchQuery = {
  query: string;
  limit?: number;
  /** Restrict to specific providers (default: all enabled). */
  providers?: EvidenceProviderId[];
  /** RF corpus modes — restrict adapters + guideline shelves. */
  corpusMode?: EvidenceCorpusMode;
  /** Prefer recent publications (years). */
  maxAgeYears?: number;
  /** Boost guidelines and systematic reviews. */
  preferHighEvidence?: boolean;
  /**
   * Unrestricted (`corpusMode` all / unset) default is cascade_kr_first.
   * Restricted corpus modes and explicit `providers` always use parallel subset.
   */
  retrievalStrategy?: EvidenceRetrievalStrategy;
};

export type ProviderStatus = "ok" | "error" | "timeout" | "skipped" | "rate_limited";

export type ProviderSearchResult = {
  provider: EvidenceProviderId;
  status: ProviderStatus;
  records: EvidenceRecord[];
  error?: string;
  latencyMs: number;
};

export type CascadeStageReport = {
  id: "guidelines" | "international" | "platform";
  label: string;
  recordCount: number;
  degraded: boolean;
  latencyMs: number;
};

export type UnifiedSearchResult = {
  query: string;
  records: EvidenceRecord[];
  providers: ProviderSearchResult[];
  totalBeforeDedup: number;
  searchedAt: string;
  /** Present when cascade_kr_first ran (fault-tolerant staged retrieval). */
  retrievalStrategy?: EvidenceRetrievalStrategy;
  cascadeStages?: CascadeStageReport[];
};

export type AssistantEvidenceStrength = "high" | "moderate" | "low" | "insufficient";

/**
 * Wave-1 Evidence MVP: distinguish sourced facts from model inference.
 * `citationIndexes` are 0-based indexes into `AssistantAnswer.citations`.
 */
export type EvidenceClaimKind = "sourced" | "inference";

export type EvidenceClaim = {
  text: string;
  kind: EvidenceClaimKind;
  citationIndexes: number[];
};

export type AssistantAnswer = {
  query: string;
  summary: string;
  evidenceStrength: AssistantEvidenceStrength;
  gradeLabel: string;
  recommendations: string[];
  contraindications: string[];
  alternatives: { name: string; rationale: string }[];
  citations: EvidenceRecord[];
  guidelines: { title: string; url: string; org: string; section?: string }[];
  disclaimers: string[];
  sourcesUsed: Partial<Record<EvidenceProviderId, ProviderStatus>>;
  searchedAt: string;
  synthesisMode: "llm" | "rules";
  /** Echo of request corpus mode (for UI empty-state copy). */
  corpusMode?: EvidenceCorpusMode;
  /**
   * Structured claims for UI/eval. Empty when `insufficient === true`.
   * Sourced claims must reference real citationIndexes; inference = model/rules without hard cite.
   */
  claims?: EvidenceClaim[];
  /** True when no citable sources — do not treat recommendations as clinical facts. */
  insufficient?: boolean;
  /** Optional RU translations of international citation titles (LLM or fallback). */
  sourceTranslations?: { id: string; titleRu: string; keyPointRu: string }[];
  /** Echo of retrieval strategy when cascade ran. */
  retrievalStrategy?: EvidenceRetrievalStrategy;
  /** Per-stage health for cascade_kr_first (fault-tolerant UI). */
  cascadeStages?: CascadeStageReport[];
};

export type RetrievalConfig = {
  ncbiApiKey?: string;
  ncbiBaseUrl?: string;
  semanticScholarApiKey?: string;
  crossrefMailto?: string;
  adapterTimeoutMs?: number;
  maxRecordsPerProvider?: number;
  enabledProviders?: EvidenceProviderId[];
  /** WHO/NICE/EMA rows from DB ingest or seed file. */
  externalGuidelines?: ExternalGuidelineRecord[];
  /**
   * Optional vault semantic search (implemented in apps/web via embed + RPC).
   * When absent, medical_vault adapter skips.
   */
  medicalVaultSearch?: (args: {
    query: string;
    limit: number;
  }) => Promise<MedicalVaultSearchHit[]>;
};

export type ExternalGuidelineRecord = {
  source: "who" | "nice" | "ema" | "rf_regulation";
  externalId: string;
  title: string;
  url: string;
  summary?: string;
  year?: number;
};

export type CacheStore = {
  /** Sync or async — adapters use `await Promise.resolve(cache.get(...))`. */
  get<T>(key: string): T | undefined | Promise<T | undefined>;
  set<T>(key: string, value: T, ttlMs: number): void | Promise<void>;
};

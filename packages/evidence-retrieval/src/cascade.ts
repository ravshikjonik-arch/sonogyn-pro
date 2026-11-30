import type {
  CascadeStageReport,
  EvidenceProviderId,
  EvidenceRecord,
  EvidenceRetrievalStrategy,
} from "./types";
import { dedupeEvidenceRecords } from "./dedup";
import { rankEvidenceRecords } from "./ranker";

export type CascadeStageId = CascadeStageReport["id"];

export type CascadeStageDef = {
  id: CascadeStageId;
  label: string;
  providers: EvidenceProviderId[];
};

/**
 * Fault-tolerant cascade order (variant A):
 * 1) Clinical guidelines / НПА / WHO·NICE·EMA·RCOG
 * 2) International literature & registries
 * 3) Platform corpus (SonoEvidence + medical vault / «мозг»)
 */
export const CASCADE_KR_FIRST_STAGES: CascadeStageDef[] = [
  {
    id: "guidelines",
    label: "Клинические рекомендации",
    providers: ["kr_mz_rf", "rf_regulation", "who", "nice", "ema", "rcog"],
  },
  {
    id: "international",
    label: "Международные исследования",
    providers: [
      "pubmed",
      "europe_pmc",
      "cochrane",
      "openalex",
      "doaj",
      "semantic_scholar",
      "clinical_trials",
      "epistemonikos",
      "grls",
      "openfda",
      "dailymed",
      "roszdravnadzor",
    ],
  },
  {
    id: "platform",
    label: "Корпус платформы",
    providers: ["static_corpus", "medical_vault"],
  },
];

export type CascadeMergeOptions = {
  limit?: number;
  maxAgeYears?: number;
  preferHighEvidence?: boolean;
};

const STAGE_ORDER: Record<CascadeStageId, number> = {
  guidelines: 0,
  international: 1,
  platform: 2,
};

function providerStage(provider: EvidenceProviderId): CascadeStageId {
  for (const stage of CASCADE_KR_FIRST_STAGES) {
    if (stage.providers.includes(provider)) return stage.id;
  }
  return "platform";
}

/**
 * Merge stage outputs so guidelines stay ahead of PubMed/vault even when scores are close.
 * Quotas keep international research visible (always-on cascade), not only when КР is empty.
 */
export function mergeCascadeStageRecords(
  stageRecords: EvidenceRecord[][],
  options: CascadeMergeOptions = {},
): EvidenceRecord[] {
  const limit = options.limit ?? 25;
  const rankedStages = stageRecords.map((records) =>
    rankEvidenceRecords(dedupeEvidenceRecords(records), {
      maxAgeYears: options.maxAgeYears,
      preferHighEvidence: options.preferHighEvidence,
    }),
  );

  const guideQuota = Math.max(3, Math.ceil(limit * 0.4));
  const researchQuota = Math.max(4, Math.ceil(limit * 0.45));
  const platformQuota = Math.max(1, limit - guideQuota - researchQuota);

  const quotas = [guideQuota, researchQuota, platformQuota];
  const picked: EvidenceRecord[] = [];
  const seen = new Set<string>();

  const tryPush = (record: EvidenceRecord): boolean => {
    const key = record.pmid
      ? `pmid:${record.pmid}`
      : record.doi
        ? `doi:${record.doi.toLowerCase()}`
        : `id:${record.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    picked.push(record);
    return true;
  };

  for (let i = 0; i < rankedStages.length; i += 1) {
    const quota = quotas[i] ?? 0;
    let taken = 0;
    for (const record of rankedStages[i] ?? []) {
      if (taken >= quota || picked.length >= limit) break;
      if (tryPush(record)) taken += 1;
    }
  }

  // Fill remaining slots from leftovers in cascade order (still KR → research → vault).
  if (picked.length < limit) {
    const leftovers = rankedStages
      .flat()
      .sort((a, b) => {
        const sa = STAGE_ORDER[providerStage(a.provider)];
        const sb = STAGE_ORDER[providerStage(b.provider)];
        if (sa !== sb) return sa - sb;
        return b.relevanceScore - a.relevanceScore;
      });
    for (const record of leftovers) {
      if (picked.length >= limit) break;
      tryPush(record);
    }
  }

  return picked;
}

export function isGuidelineProvider(provider: EvidenceProviderId): boolean {
  return CASCADE_KR_FIRST_STAGES[0]!.providers.includes(provider);
}

export function cascadeStageForProvider(provider: EvidenceProviderId): CascadeStageId {
  return providerStage(provider);
}

/** Should unrestricted search use cascade? Explicit parallel / provider filter wins. */
export function shouldUseCascadeKrFirst(query: {
  corpusMode?: string;
  providers?: EvidenceProviderId[];
  retrievalStrategy?: EvidenceRetrievalStrategy;
}): boolean {
  if (query.retrievalStrategy === "parallel") return false;
  if (query.providers?.length) return false;
  if (query.corpusMode && query.corpusMode !== "all") return false;
  // Default for unrestricted: cascade_kr_first (including explicit or unset).
  return true;
}

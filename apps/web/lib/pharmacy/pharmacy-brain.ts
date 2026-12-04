import type { GrlsHit, GrlsStatus } from "./grls-search";

/** Fields the open GRLS extract does not contain. The brain must not invent them. */
export const PHARMACY_ABSENT_FOR_BRAIN = [
  "inn",
  "dosageForm",
  "pharmacotherapeuticGroup",
  "mechanism",
  "administration",
] as const;

export type PharmacyPregnancyBrief = {
  categoryLabel: string;
  trimesterNotes: string;
  summary: string;
  alternatives: string | null;
};

export type PharmacyBrainCard = {
  tradeName: string;
  registrationNumber: string;
  status: GrlsStatus;
  statusLabel: string;
  registeredOn: string;
  endsOn: string;
  registryUrl: string;
  heldLocally: ["tradeName", "registrationNumber", "registeredOn", "endsOn", "status"];
  absentLocally: typeof PHARMACY_ABSENT_FOR_BRAIN;
  pregnancyNote: PharmacyPregnancyBrief | null;
  askPregnancy: string;
};

export function pharmacyPregnancyQuestion(hit: Pick<GrlsHit, "tradeName" | "registrationNumber" | "statusLabel">): string {
  return `Можно ли при беременности препарат «${hit.tradeName}», удостоверение ${hit.registrationNumber}, ${hit.statusLabel}?`;
}

export function pharmacyBrainCard(hit: GrlsHit, pregnancyNote: PharmacyPregnancyBrief | null = null): PharmacyBrainCard {
  return {
    tradeName: hit.tradeName,
    registrationNumber: hit.registrationNumber,
    status: hit.status,
    statusLabel: hit.statusLabel,
    registeredOn: hit.registeredOn,
    endsOn: hit.endsOn,
    registryUrl: hit.registryUrl,
    heldLocally: ["tradeName", "registrationNumber", "registeredOn", "endsOn", "status"],
    absentLocally: PHARMACY_ABSENT_FOR_BRAIN,
    pregnancyNote,
    askPregnancy: pharmacyPregnancyQuestion(hit),
  };
}

export function pharmacyAssistantHref(hit: Pick<GrlsHit, "tradeName" | "registrationNumber" | "statusLabel">): string {
  const question = pharmacyPregnancyQuestion(hit);
  return `/tools/refs/evidence-assistant?corpus=all&q=${encodeURIComponent(question)}`;
}

import { grlsRecordUrl, grlsStatus, moscowDateIso, normalizeGrlsQuery, type GrlsHit, type GrlsIndex } from "./grls-search";

export const COMPARISON_NOTE =
  "Одинаковое торговое название не является доказательством взаимозаменяемости. МНН в этой выгрузке нет.";

export type RegistrationComparison = {
  tradeName: string;
  tradeNameNormalized: string;
  total: number;
  shown: GrlsHit[];
  interchangeable: false;
  innInExtract: false;
  note: string;
};

export function compareRegistrations(
  index: GrlsIndex,
  tradeName: string,
  options: { today?: string; limit?: number } = {},
): RegistrationComparison | null {
  const key = normalizeGrlsQuery(tradeName);
  if (key.length < 2) return null;
  const today = options.today ?? moscowDateIso();
  const shownLimit = options.limit ?? 30;
  const matches: GrlsHit[] = [];
  for (const item of index.items) {
    if (normalizeGrlsQuery(item[1]) !== key) continue;
    const status = grlsStatus(item[3], today);
    matches.push({
      registrationNumber: item[0],
      tradeName: item[1],
      registeredOn: item[2],
      endsOn: item[3],
      status: status.status,
      statusLabel: status.statusLabel,
      registryUrl: grlsRecordUrl(item[0]),
    });
  }
  if (matches.length < 2) return null;
  matches.sort((a, b) => {
    if (a.status === "active" && b.status !== "active") return -1;
    if (b.status === "active" && a.status !== "active") return 1;
    return a.registrationNumber.localeCompare(b.registrationNumber, "ru");
  });
  return {
    tradeName: matches[0]?.tradeName ?? tradeName,
    tradeNameNormalized: key,
    total: matches.length,
    shown: matches.slice(0, shownLimit),
    interchangeable: false,
    innInExtract: false,
    note: COMPARISON_NOTE,
  };
}

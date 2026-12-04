export type GrlsIndexItem = [string, string, string, string];

export type GrlsIndex = {
  source: string;
  sourceUrl: string;
  downloadUrl: string;
  registryUrl: string;
  revision: number;
  createdAt: string;
  count: number;
  items: GrlsIndexItem[];
};

export type GrlsStatus = "active" | "expired" | "unspecified";

export type GrlsHit = {
  registrationNumber: string;
  tradeName: string;
  registeredOn: string;
  endsOn: string;
  status: GrlsStatus;
  statusLabel: string;
  registryUrl: string;
};

export const GRLS_EXTRACT_NOTE =
  "В этой выгрузке есть торговое название, номер удостоверения и даты. МНН отдельным полем, держатель, форма выпуска и текст инструкции в файл не входят: их открывают в ГРЛС по номеру.";

export function moscowDateIso(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Moscow",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function normalizeGrlsQuery(value: string): string {
  return value
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[®™"'«»]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function grlsRecordUrl(registrationNumber: string): string {
  return `https://grls.rosminzdrav.ru/Default.aspx?search=${encodeURIComponent(registrationNumber)}`;
}

export function grlsStatus(endsOn: string, todayIso: string): { status: GrlsStatus; statusLabel: string } {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(endsOn.trim());
  if (!match) {
    return { status: "unspecified", statusLabel: "Дата окончания в выгрузке не указана" };
  }
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  if (iso < todayIso) {
    return { status: "expired", statusLabel: `Срок истёк ${endsOn}` };
  }
  return { status: "active", statusLabel: `Действует до ${endsOn}` };
}

function scoreItem(number: string, trade: string, query: string): number {
  const normalizedNumber = normalizeGrlsQuery(number);
  const normalizedTrade = normalizeGrlsQuery(trade);
  const compactQuery = query.replace(/\s/g, "");
  if (normalizedNumber.replace(/\s/g, "") === compactQuery) return 100;
  if (normalizedTrade === query) return 90;
  if (query.length >= 2 && normalizedTrade.startsWith(query)) return 80;
  const tokens = query.split(" ").filter((token) => token.length >= 3);
  if (tokens.length > 1 && tokens.every((token) => normalizedTrade.includes(token))) return 75;
  if (query.length >= 3 && normalizedTrade.includes(query)) return 70;
  const numberQueryOk = /\d/.test(query) || query.length >= 5;
  if (numberQueryOk && normalizedNumber.includes(compactQuery)) return 60;
  return 0;
}

export type GrlsPartition = {
  active: GrlsHit[];
  other: GrlsHit[];
  activeCount: number;
  otherCount: number;
};

function rankedHits(index: GrlsIndex, query: string, today: string): GrlsHit[] {
  const normalized = normalizeGrlsQuery(query);
  if (normalized.length < 2) return [];
  const ranked: Array<{ item: GrlsIndexItem; score: number }> = [];
  for (const item of index.items) {
    const score = scoreItem(item[0], item[1], normalized);
    if (score > 0) ranked.push({ item, score });
  }
  ranked.sort((a, b) => b.score - a.score || a.item[1].localeCompare(b.item[1], "ru") || a.item[0].localeCompare(b.item[0], "ru"));
  return ranked.map(({ item }) => {
    const status = grlsStatus(item[3], today);
    return {
      registrationNumber: item[0],
      tradeName: item[1],
      registeredOn: item[2],
      endsOn: item[3],
      status: status.status,
      statusLabel: status.statusLabel,
      registryUrl: grlsRecordUrl(item[0]),
    };
  });
}

export function searchGrls(
  index: GrlsIndex,
  query: string,
  options: { limit?: number; today?: string } = {},
): GrlsHit[] {
  const today = options.today ?? moscowDateIso();
  const limit = options.limit ?? 25;
  return rankedHits(index, query, today).slice(0, limit);
}

/** Active certificates first, so the opened card is one that can still be prescribed. */
export function searchGrlsPartition(
  index: GrlsIndex,
  query: string,
  options: { today?: string; activeLimit?: number; otherLimit?: number } = {},
): GrlsPartition {
  const hits = rankedHits(index, query, options.today ?? moscowDateIso());
  const activeLimit = options.activeLimit ?? 15;
  const otherLimit = options.otherLimit ?? 12;
  const active: GrlsHit[] = [];
  const other: GrlsHit[] = [];
  let activeCount = 0;
  let otherCount = 0;
  for (const hit of hits) {
    if (hit.status === "active") {
      activeCount += 1;
      if (active.length < activeLimit) active.push(hit);
    } else {
      otherCount += 1;
      if (other.length < otherLimit) other.push(hit);
    }
  }
  return { active, other, activeCount, otherCount };
}

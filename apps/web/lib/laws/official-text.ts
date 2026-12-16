import DOMPurify from "isomorphic-dompurify";

const PORTAL_ORIGIN = "http://actual.pravo.gov.ru:8000/api/ebpi";
const CACHE_SECONDS = 60 * 60 * 12;
const MAX_HTML_CHARS = 4_000_000;

const LAW_HTML_TAGS = [
  "p",
  "br",
  "span",
  "b",
  "i",
  "strong",
  "em",
  "sup",
  "sub",
  "h1",
  "h2",
  "h3",
  "h4",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "ul",
  "ol",
  "li",
] as const;

export type PortalRedaction = {
  redid?: number;
  reddate?: string;
  statename?: string;
  redcaption?: string;
  actual?: boolean;
  hascontent?: boolean;
};

export type OfficialLawText = {
  redactionOn: string;
  portalStatus: string;
  portalNote: string;
  html: string;
};

/** The portal marks one redaction as the one it shows. We do not pick another. */
export function pickActualRedaction(redactions: readonly PortalRedaction[]): PortalRedaction | null {
  const actual = redactions.filter(
    (item) => item.actual === true && item.hascontent !== false && typeof item.redid === "number",
  );
  if (actual.length === 0) return null;
  return actual.reduce((latest, item) => ((item.reddate ?? "") > (latest.reddate ?? "") ? item : latest));
}

export function portalRedactionDate(reddate: string | undefined): string | null {
  if (!reddate || !/^\d{8}$/.test(reddate)) return null;
  return `${reddate.slice(0, 4)}-${reddate.slice(4, 6)}-${reddate.slice(6, 8)}`;
}

/** Keep the statute words. Drop scripts, links and portal command attributes. */
export function sanitizeOfficialLawHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [...LAW_HTML_TAGS],
    ALLOWED_ATTR: ["colspan", "rowspan"],
    ALLOW_DATA_ATTR: false,
  });
}

async function portalJson(path: string): Promise<unknown> {
  const response = await fetch(`${PORTAL_ORIGIN}/${path}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; SonoGynPro/1.0; +https://sonogyn-pro.ru)",
    },
    next: { revalidate: CACHE_SECONDS },
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) {
    throw new Error("portal");
  }
  return response.json();
}

export async function loadOfficialLawText(portalDocId: number): Promise<OfficialLawText> {
  const redactionsPayload = await portalJson(
    `redactions/?bpa=ebpi&t=${encodeURIComponent(JSON.stringify({ docid: portalDocId }))}`,
  );
  const redactions = readRedactions(redactionsPayload);
  const current = pickActualRedaction(redactions);
  const redactionOn = portalRedactionDate(current?.reddate);
  if (!current?.redid || !redactionOn) {
    throw new Error("redaction");
  }

  const textPayload = await portalJson(`redtext?bpa=ebpi&t=${current.redid}&ttl=0`);
  const rawHtml = readRedtext(textPayload);
  if (rawHtml.length > MAX_HTML_CHARS) {
    throw new Error("size");
  }
  const html = sanitizeOfficialLawHtml(rawHtml).trim();
  if (html.length < 200) {
    throw new Error("empty");
  }

  return {
    redactionOn,
    portalStatus: (current.statename ?? "").trim(),
    portalNote: (current.redcaption ?? "").trim(),
    html,
  };
}

function readRedactions(payload: unknown): PortalRedaction[] {
  if (!payload || typeof payload !== "object") return [];
  const redactions = (payload as { redactions?: unknown }).redactions;
  return Array.isArray(redactions) ? (redactions as PortalRedaction[]) : [];
}

function readRedtext(payload: unknown): string {
  if (!payload || typeof payload !== "object") return "";
  const html = (payload as { redtext?: unknown }).redtext;
  return typeof html === "string" ? html : "";
}

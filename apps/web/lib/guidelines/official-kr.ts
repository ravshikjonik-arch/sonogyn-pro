const API = "https://apicr.minzdrav.gov.ru/api.ashx";
const CACHE_SECONDS = 60 * 60 * 12;
const MAX_HTML_CHARS = 4_000_000;
const MAX_IMAGE_CHARS = 400_000;
const SOURCE_BLOB_TITLE = "Исходный документ";

const KR_HTML_TAGS = new Set([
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
  "img",
]);

export type OfficialKrSection = {
  title: string;
  html: string;
};

export type OfficialKrDocument = {
  rubricatorId: string;
  publishDate: string;
  portalStatus: string;
  sections: OfficialKrSection[];
};

export function rubricatorIdFromOfficialUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.hostname !== "cr.minzdrav.gov.ru") return null;
    const match = /^\/preview-cr\/(\d{1,6}_\d{1,3})\/?$/.exec(parsed.pathname);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export function sanitizeOfficialKrHtml(html: string): string {
  const withoutDanger = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(
      /<\s*(script|style|iframe|object|embed|link|meta|form|input|button|textarea|select|svg|math)\b[\s\S]*?<\s*\/\s*\1\s*>/gi,
      "",
    )
    .replace(/<\s*(script|style|iframe|object|embed|link|meta|form|input|button|textarea|select|svg|math)\b[^>]*>/gi, "");

  return withoutDanger.replace(/<\/?([a-zA-Z][\w:-]*)\b([^>]*)>/g, (full, rawName: string, rawAttrs: string) => {
    const tag = rawName.toLowerCase();
    if (!KR_HTML_TAGS.has(tag)) return "";
    if (full.startsWith("</")) return tag === "br" || tag === "img" ? "" : `</${tag}>`;
    if (tag === "br") return "<br>";
    if (tag === "img") return imgTag(rawAttrs);
    if (tag === "td" || tag === "th") {
      const span = spanAttr(rawAttrs);
      return span ? `<${tag} ${span}>` : `<${tag}>`;
    }
    return `<${tag}>`;
  });
}

export function buildOfficialKrDocument(rubricatorId: string, payload: unknown): OfficialKrDocument {
  if (!/^\d{1,6}_\d{1,3}$/.test(rubricatorId)) {
    throw new Error("id");
  }
  const root = asRecord(payload);
  const obj = asRecord(root?.obj);
  const rawSections = Array.isArray(obj?.sections) ? obj.sections : [];
  const sections = rawSections
    .map(readSection)
    .filter((section): section is OfficialKrSection => section !== null);
  const structured = sections.filter((section) => section.title !== SOURCE_BLOB_TITLE);
  const chosen = structured.length > 0 ? structured : sections.filter((section) => section.title === SOURCE_BLOB_TITLE);
  const htmlSize = chosen.reduce((sum, section) => sum + section.html.length, 0);
  if (chosen.length === 0 || htmlSize < 80 || htmlSize > MAX_HTML_CHARS) {
    throw new Error("empty");
  }
  return {
    rubricatorId,
    publishDate: publishDate(root?.publish_date),
    portalStatus: portalStatus(root?.apply_status),
    sections: chosen,
  };
}

export async function loadOfficialKr(rubricatorId: string): Promise<OfficialKrDocument> {
  if (!/^\d{1,6}_\d{1,3}$/.test(rubricatorId)) {
    throw new Error("id");
  }
  const response = await fetch(`${API}?op=GetClinrec2&id=${encodeURIComponent(rubricatorId)}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (compatible; SonoGynPro/1.0; +https://sonogyn-pro.ru)",
    },
    next: { revalidate: CACHE_SECONDS },
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok) throw new Error("portal");
  return buildOfficialKrDocument(rubricatorId, await response.json());
}

function readSection(value: unknown): OfficialKrSection | null {
  const section = asRecord(value);
  if (!section) return null;
  const title = cleanText(section.title, 240);
  const html = `${piece(section.content)}${nestedHtml(section.data)}`.trim();
  if (!html) return null;
  return { title: title || "Текст", html };
}

function nestedHtml(value: unknown): string {
  if (!Array.isArray(value)) return "";
  return value
    .map((item) => {
      const row = asRecord(item);
      if (!row) return "";
      const title = cleanText(row.title, 240);
      const body = piece(row.content);
      if (!title && !body) return "";
      return `${title ? `<h3>${escapeHtml(title)}</h3>` : ""}${body}`;
    })
    .join("");
}

function piece(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/<[a-z]/i.test(trimmed)) return sanitizeOfficialKrHtml(trimmed);
  return `<p>${escapeHtml(trimmed)}</p>`;
}

function publishDate(value: unknown): string {
  if (typeof value !== "string") return "";
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(value);
  return match?.[1] ?? "";
}

function portalStatus(value: unknown): string {
  const text = cleanText(value, 80);
  if (!text || /[<>]/.test(text)) return "";
  return text;
}

function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function spanAttr(attrs: string): string {
  const parts: string[] = [];
  for (const name of ["colspan", "rowspan"] as const) {
    const match = new RegExp(`${name}\\s*=\\s*"(\\d+)"`, "i").exec(attrs);
    const value = Number(match?.[1] ?? "");
    if (Number.isInteger(value) && value > 0 && value < 50) parts.push(`${name}="${value}"`);
  }
  return parts.join(" ");
}

function imgTag(attrs: string): string {
  const match = /\ssrc\s*=\s*(?:"([^"]+)"|'([^']+)')/i.exec(` ${attrs}`);
  const src = match?.[1] ?? match?.[2] ?? "";
  if (!/^data:image\/(?:png|jpeg);base64,[a-z0-9+/]+=*$/i.test(src)) return "";
  if (src.length > MAX_IMAGE_CHARS) return "";
  return `<img src="${src}" alt="">`;
}

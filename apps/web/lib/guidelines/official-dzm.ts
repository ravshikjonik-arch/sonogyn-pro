const MOS_API = "https://www.mos.ru/api/documents/v2/frontend/json/ru/documents";
const MAX_HTML_CHARS = 4_000_000;

const DZM_HTML_TAGS = new Set([
  "p",
  "br",
  "b",
  "strong",
  "em",
  "i",
  "sub",
  "sup",
  "h1",
  "h2",
  "h3",
  "h4",
  "ul",
  "ol",
  "li",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
]);

export type OfficialDzmDocument = {
  mosId: string;
  publishedAt: string;
  html: string;
  attachments: string[];
};

export function mosDocumentIdFromOfficialUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.hostname !== "www.mos.ru") return null;
    const match = /^\/dzdrav\/documents\/department-acts\/view\/(\d{6,12})\/?$/.exec(parsed.pathname);
    return match?.[1] ?? null;
  } catch {
    return null;
  }
}

export function sanitizeOfficialDzmHtml(html: string): string {
  const withoutDanger = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(
      /<\s*(script|style|iframe|object|embed|link|meta|form|input|button|textarea|select|svg|math)\b[\s\S]*?<\s*\/\s*\1\s*>/gi,
      "",
    )
    .replace(/<\s*(script|style|iframe|object|embed|link|meta|form|input|button|textarea|select|svg|math)\b[^>]*>/gi, "");

  return withoutDanger.replace(/<\/?([a-zA-Z][\w:-]*)\b[^>]*>/g, (full, rawName: string) => {
    const tag = rawName.toLowerCase();
    if (!DZM_HTML_TAGS.has(tag)) return "";
    if (full.startsWith("</")) return tag === "br" ? "" : `</${tag}>`;
    if (tag === "br") return "<br>";
    return `<${tag}>`;
  });
}

export function buildOfficialDzmDocument(mosId: string, payload: unknown): OfficialDzmDocument {
  const items = payload && typeof payload === "object" && "items" in payload ? payload.items : null;
  const row = Array.isArray(items) ? items[0] : null;
  if (!row || typeof row !== "object") {
    throw new Error("empty");
  }
  const record = row as { text?: unknown; date_published?: unknown; attachments?: unknown };
  const raw = typeof record.text === "string" ? record.text : "";
  const html = sanitizeOfficialDzmHtml(raw);
  if (html.length < 80 || html.length > MAX_HTML_CHARS) {
    throw new Error("empty");
  }
  const attachments = Array.isArray(record.attachments)
    ? record.attachments.map((item) => {
        if (!item || typeof item !== "object" || !("name" in item)) return "Файл без названия";
        const name = item.name;
        return typeof name === "string" && name.trim() ? name.trim() : "Файл без названия";
      })
    : [];
  const published = typeof record.date_published === "string" ? record.date_published.slice(0, 10) : "";
  return { mosId, publishedAt: published, html, attachments };
}

export async function loadOfficialDzm(mosId: string): Promise<OfficialDzmDocument> {
  const filter = encodeURIComponent(JSON.stringify({ id: Number(mosId), institution_id: 9479090 }));
  const response = await fetch(`${MOS_API}?expand=attachments&filter=${filter}`, {
    signal: AbortSignal.timeout(25_000),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("upstream");
  return buildOfficialDzmDocument(mosId, await response.json());
}

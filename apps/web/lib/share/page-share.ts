/** Share the current page link only. Never the document body or patient fields. */

const BLOCKED_PREFIXES = [
  "/patients",
  "/profile",
  "/admin",
  "/author",
  "/workspace",
  "/verify",
  "/paywall",
  "/login",
  "/register",
  "/cases",
];

const SENSITIVE_QUERY =
  /^(patient|patientid|patient_id|name|fio|snils|phone|email|birth|birthdate|token|access_token|refresh_token|code|session)$/i;

const NOTE = "Справочно, не диагноз и не юридическое заключение.";

export function pageShareAllowed(pathname: string): boolean {
  const path = (pathname.split("?")[0] || "/").replace(/\/+$/, "") || "/";
  return !BLOCKED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export function shareTitleFromDocument(title: string): string {
  const cleaned = title.replace(/\s*[|—–-]\s*SonoGyn Pro\s*$/i, "").trim();
  return cleaned || "SonoGyn Pro";
}

/** Returns a shareable URL, or null when this page must not leave the site. */
export function shareUrlForPage(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (!pageShareAllowed(url.pathname)) return null;
  for (const key of [...url.searchParams.keys()]) {
    if (SENSITIVE_QUERY.test(key)) url.searchParams.delete(key);
  }
  return url.toString();
}

export type PageShareLinks = {
  title: string;
  text: string;
  url: string;
  mailto: string;
  telegram: string;
  whatsapp: string;
};

export function buildPageShareLinks(input: { title: string; url: string }): PageShareLinks {
  const title = shareTitleFromDocument(input.title);
  const text = `${title}. ${NOTE}`;
  const mailBody = `${title}\n${input.url}\n\n${NOTE}`;
  return {
    title,
    text,
    url: input.url,
    mailto: `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(mailBody)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(input.url)}&text=${encodeURIComponent(text)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text}\n${input.url}`)}`,
  };
}

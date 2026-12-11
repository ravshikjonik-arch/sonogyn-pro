import { readLegalPublicProfile } from "@/lib/config/legal";
import { signUnsubscribeToken } from "@/lib/mail/unsubscribe-token";

function appOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://sonogyn-pro.ru";
  return raw.replace(/\/$/, "");
}

export function unsubscribePageUrl(email?: string): string {
  const origin = `${appOrigin()}/unsubscribe`;
  if (!email) return origin;
  const token = signUnsubscribeToken(email);
  if (!token) return origin;
  return `${origin}?token=${encodeURIComponent(token)}`;
}

export function unsubscribeMailto(): string {
  const email = readLegalPublicProfile().supportEmail;
  return `mailto:${email}?subject=${encodeURIComponent("Отписка от писем SonoGyn Pro")}`;
}

/** Хвост служебного письма: куда нажать, чтобы больше не писали. */
export function unsubscribeEmailLines(email?: string): string[] {
  const support = readLegalPublicProfile().supportEmail;
  const page = unsubscribePageUrl(email);
  const lines = ["", "Чтобы больше не получать такие письма:", page];
  if (!email || page.endsWith("/unsubscribe")) {
    lines.push(`или напишите на ${support} с темой «Отписка».`);
  }
  return lines;
}

export function listUnsubscribeHeaders(email?: string): Record<string, string> {
  const token = email ? signUnsubscribeToken(email) : null;
  if (!token) return { "List-Unsubscribe": `<${unsubscribeMailto()}>` };
  const url = `${appOrigin()}/api/mail/unsubscribe?token=${encodeURIComponent(token)}`;
  return {
    "List-Unsubscribe": `<${url}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

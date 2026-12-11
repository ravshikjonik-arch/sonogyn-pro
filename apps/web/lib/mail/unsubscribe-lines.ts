import { readLegalPublicProfile } from "@/lib/config/legal";

function appOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim() || "https://sonogyn-pro.ru";
  return raw.replace(/\/$/, "");
}

export function unsubscribePageUrl(): string {
  return `${appOrigin()}/unsubscribe`;
}

export function unsubscribeMailto(): string {
  const email = readLegalPublicProfile().supportEmail;
  return `mailto:${email}?subject=${encodeURIComponent("Отписка от писем SonoGyn Pro")}`;
}

/** Хвост служебного письма: куда нажать, чтобы больше не писали. */
export function unsubscribeEmailLines(): string[] {
  const email = readLegalPublicProfile().supportEmail;
  return [
    "",
    "Чтобы больше не получать такие письма:",
    unsubscribePageUrl(),
    `или напишите на ${email} с темой «Отписка».`,
  ];
}

export function listUnsubscribeHeaders(): Record<string, string> {
  return { "List-Unsubscribe": `<${unsubscribeMailto()}>` };
}

import { colibriChatUrl, isColibriEnabled } from "@/lib/ai/gateway/resolve";

import { PHARMACIST_SYSTEM, responseInventsClinical } from "./pharmacist";

export function colibriPharmacistConfigured(): boolean {
  return isColibriEnabled();
}

/**
 * Colibri only. The gateway chain is not used, so the card is not sent to a cloud model.
 * `prompt` must already be the grounded JSON (card + source registry), never patient text.
 */
export async function completePharmacistWithColibri(
  prompt: string,
): Promise<{ ok: true; text: string } | { ok: false; reason: string }> {
  if (!isColibriEnabled()) return { ok: false, reason: "colibri_off" };
  const model = process.env.COLIBRI_MODEL?.trim() || "default";
  const key = process.env.COLIBRI_API_KEY?.trim() || "colibri-local";
  let response: Response;
  try {
    response = await fetch(colibriChatUrl(), {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        messages: [
          { role: "system", content: PHARMACIST_SYSTEM },
          { role: "user", content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    return { ok: false, reason: "colibri_unreachable" };
  }
  if (!response.ok) return { ok: false, reason: "colibri_http" };
  let json: unknown;
  try {
    json = await response.json();
  } catch {
    return { ok: false, reason: "colibri_invalid_json" };
  }
  const text = readContent(json).trim();
  if (!text) return { ok: false, reason: "colibri_empty" };
  if (responseInventsClinical(text)) return { ok: false, reason: "colibri_invented" };
  return { ok: true, text };
}

function readContent(json: unknown): string {
  if (!json || typeof json !== "object") return "";
  const choices = (json as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || !choices[0] || typeof choices[0] !== "object") return "";
  const message = (choices[0] as { message?: { content?: unknown } }).message;
  return typeof message?.content === "string" ? message.content : "";
}

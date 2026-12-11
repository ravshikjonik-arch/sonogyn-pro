import { createHmac, timingSafeEqual } from "node:crypto";

const VERSION = "v1";

/** Адрес для списка отказов: без пробелов, в одном регистре. */
export function normalizeOptOutEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  if (email.length < 3 || email.length > 320) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

function signingSecret(): string | null {
  const dedicated = process.env.UNSUBSCRIBE_TOKEN_SECRET?.trim();
  if (dedicated && dedicated.length >= 16) return dedicated;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (service && service.length >= 16) return service;
  return null;
}

function macFor(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

/** Подпись адреса. Без секрета ссылка не выпускается. */
export function signUnsubscribeToken(email: string): string | null {
  const normalized = normalizeOptOutEmail(email);
  const secret = signingSecret();
  if (!normalized || !secret) return null;
  const payload = Buffer.from(`${VERSION}:${normalized}`, "utf8").toString("base64url");
  return `${payload}.${macFor(payload, secret)}`;
}

/** Проверка ссылки из письма. Чужую подпись не принимает. */
export function verifyUnsubscribeToken(token: string): string | null {
  const secret = signingSecret();
  if (!secret) return null;
  const dot = token.indexOf(".");
  if (dot <= 0 || dot === token.length - 1) return null;
  const payload = token.slice(0, dot);
  const mac = token.slice(dot + 1);
  const expected = macFor(payload, secret);
  const a = Buffer.from(expected);
  const b = Buffer.from(mac);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  let decoded: string;
  try {
    decoded = Buffer.from(payload, "base64url").toString("utf8");
  } catch {
    return null;
  }
  if (!decoded.startsWith(`${VERSION}:`)) return null;
  return normalizeOptOutEmail(decoded.slice(VERSION.length + 1));
}

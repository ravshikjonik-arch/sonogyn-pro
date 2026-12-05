import { NextResponse } from "next/server";

export type PatientIdentifierKind = "phone" | "snils" | "oms" | "passport";

const KIND_LABEL: Record<PatientIdentifierKind, string> = {
  phone: "мобильный телефон",
  snils: "СНИЛС",
  oms: "полис ОМС",
  passport: "серию и номер паспорта",
};

/** +7 / 8 and a mobile prefix 9xx, with optional separators. */
const PHONE_RE = /(?:\+7|8)[\s-]*\(?9\d{2}\)?[\s-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}(?!\d)/g;
/** 000-000-000 00 or 000-000-000-00. */
const SNILS_SEPARATED_RE = /\b\d{3}-\d{3}-\d{3}[\s-]\d{2}\b/g;
/** 11 digits as their own token (not a longer run). */
const SNILS_PLAIN_RE = /\b\d{11}\b/g;
/** OMS policy of the current sample: 16 digits, optional grouping. */
const OMS_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g;
/** Passport series (4) and number (6), with a separator. */
const PASSPORT_RE = /\b(?:\d{4}[\s-]\d{6}|\d{2}\s\d{2}\s\d{6})\b/g;

function rangesOverlap(span: [number, number], ranges: Array<[number, number]>): boolean {
  return ranges.some(([start, end]) => span[0] < end && span[1] > start);
}

/**
 * Pure check. Does not log the text.
 * A mobile number is reported as a phone, not also as an 11-digit SNILS.
 */
export function findPatientIdentifiers(
  text: string,
): { ok: true } | { ok: false; kinds: PatientIdentifierKind[]; message: string } {
  if (!text.trim()) return { ok: true };

  const kinds = new Set<PatientIdentifierKind>();
  const occupied: Array<[number, number]> = [];

  for (const match of text.matchAll(PHONE_RE)) {
    kinds.add("phone");
    const start = match.index ?? 0;
    occupied.push([start, start + match[0].length]);
  }

  for (const pattern of [SNILS_SEPARATED_RE, SNILS_PLAIN_RE]) {
    for (const match of text.matchAll(pattern)) {
      const start = match.index ?? 0;
      const span: [number, number] = [start, start + match[0].length];
      if (rangesOverlap(span, occupied)) continue;
      kinds.add("snils");
      occupied.push(span);
    }
  }

  for (const match of text.matchAll(OMS_RE)) {
    const start = match.index ?? 0;
    const span: [number, number] = [start, start + match[0].length];
    if (rangesOverlap(span, occupied)) continue;
    kinds.add("oms");
    occupied.push(span);
  }

  for (const match of text.matchAll(PASSPORT_RE)) {
    const start = match.index ?? 0;
    const span: [number, number] = [start, start + match[0].length];
    if (rangesOverlap(span, occupied)) continue;
    kinds.add("passport");
  }

  if (kinds.size === 0) return { ok: true };

  const ordered = (["phone", "snils", "oms", "passport"] as const).filter((kind) => kinds.has(kind));
  const message = `Уберите из текста: ${ordered.map((kind) => KIND_LABEL[kind]).join(", ")}. Не вводите идентификаторы пациента.`;
  return { ok: false, kinds: [...ordered], message };
}

export function collectIdentifierText(value: unknown): string[] {
  const out: string[] = [];
  const walk = (node: unknown) => {
    if (typeof node === "string") {
      out.push(node);
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (node && typeof node === "object") {
      for (const item of Object.values(node as Record<string, unknown>)) walk(item);
    }
  };
  walk(value);
  return out;
}

/** 400 with a Russian message that names what to remove. Does not log the text. */
export function rejectIfPatientIdentifiers(
  parts: Array<string | null | undefined>,
): NextResponse | null {
  const text = parts.filter((part): part is string => typeof part === "string" && part.length > 0).join("\n");
  const found = findPatientIdentifiers(text);
  if (found.ok) return null;
  return NextResponse.json({ error: found.message, code: "patient_identifier" }, { status: 400 });
}

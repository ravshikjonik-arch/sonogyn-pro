export const PHARMACY_RECENT_LIMIT = 5;

function fold(value: string): string {
  return value.trim().toLowerCase().replace(/ё/g, "е");
}

/** Keep a short query only when it is long enough to be a drug name or contains a certificate digit. */
export function shouldRememberPharmacyQuery(query: string): boolean {
  const trimmed = query.trim();
  return trimmed.length >= 4 || /\d/.test(trimmed);
}

/**
 * Newest query first. A shorter pause while typing ("пара") is replaced by the finished name
 * ("парацетамол") so the chips stay the drugs the doctor actually looked up.
 */
export function rememberPharmacyQuery(
  previous: readonly string[],
  query: string,
  limit = PHARMACY_RECENT_LIMIT,
): string[] {
  const trimmed = query.trim().replace(/\s+/g, " ");
  if (!shouldRememberPharmacyQuery(trimmed)) return [...previous];
  const key = fold(trimmed);
  const kept = previous.filter((item) => {
    const other = fold(item);
    if (!other) return false;
    return !(key.startsWith(other) || other.startsWith(key));
  });
  return [trimmed, ...kept].slice(0, limit);
}

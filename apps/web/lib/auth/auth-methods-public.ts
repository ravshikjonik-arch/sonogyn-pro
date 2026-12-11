const TRUE = new Set(["true", "1", "yes"]);
const FALSE = new Set(["false", "0", "no"]);

function envFlag(raw: string | undefined): "true" | "false" | "unset" {
  const v = (raw ?? "").trim().toLowerCase();
  if (TRUE.has(v)) return "true";
  if (FALSE.has(v)) return "false";
  return "unset";
}

/**
 * Только публичный флаг. Секреты SMS сюда не входят:
 * файл импортируют страницы, которые видит браузер.
 */
export function isAuthEmailOnlyClient(): boolean {
  const allow = envFlag(process.env.NEXT_PUBLIC_AUTH_ALLOW_PHONE);
  if (allow === "true") return false;
  if (allow === "false") return true;
  return true;
}

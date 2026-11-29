/**
 * Когда UI шлёт запрос на серверный мозг (книги + тот же ClinicalBrain), а не только в браузер.
 */
/** Калькуляторные триггеры (без \\b — кириллица в JS). */
const OFFLINE_ENGINE_RE =
  /(?:ктр|клтр|crl|(?:^|\s)нт(?:\s|$)|(?:^|\s)nt(?:\s|$)|cpr|пупочн|мозгов|би-радс|bi-rads|ti-rads|o-rads|орадс|figo|миом|bishop|vbac)/i;

/** Чистый расчёт с цифрами — можно оставить офлайн при сбое сервера. */
export function preferOfflineEngines(text: string): boolean {
  const t = text.trim();
  if (t.length < 2) return false;
  if (!OFFLINE_ENGINE_RE.test(t)) return false;
  return /\d/.test(t) || /(?:^|\s)\d+([.,]\d+)?(\s*(мм|см|нед|mm|cm|week))?/i.test(t);
}

export function shouldUseServerBrain(opts: {
  evidenceMode: boolean;
  llmMode: boolean;
  privateBooksLoaded: number;
  lexiconChunks?: number;
  text: string;
}): boolean {
  if (opts.evidenceMode || opts.llmMode) return true;
  if ((opts.lexiconChunks ?? 0) > 0) return true;
  if (opts.privateBooksLoaded > 0) return true;
  return false;
}
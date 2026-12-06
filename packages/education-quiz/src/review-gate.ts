export type ReviewStatus = "draft" | "in_review" | "approved" | "retired";

export type ReviewDecisionInput = {
  nextStatus: ReviewStatus;
  sourceId?: string | null;
  sourceStatus?: ReviewStatus | null;
};

export type ImportQuizShape = {
  lastReviewed?: string | null;
  sources?: { id: string }[] | null;
  questions: { sourceId?: string | null }[];
};

/** Утверждает только материал с уже проверенным источником. Черновик модели сюда не проходит. */
export function decideReview(input: ReviewDecisionInput): { ok: true } | { ok: false; error: string } {
  if (input.nextStatus !== "approved") return { ok: true };
  if (!input.sourceId?.trim()) {
    return { ok: false, error: "Нельзя утвердить материал без источника." };
  }
  if (input.sourceStatus !== "approved") {
    return { ok: false, error: "Источник ещё не проверен экспертом." };
  }
  return { ok: true };
}

/**
 * Импорт уже лежащего банка.
 * approved — только если есть дата проверки и у каждого вопроса источник из списка банка.
 */
export function importReviewStatus(bank: ImportQuizShape): ReviewStatus {
  const reviewed = bank.lastReviewed?.trim();
  const sources = bank.sources ?? [];
  if (!reviewed || sources.length === 0 || bank.questions.length === 0) return "draft";
  const ids = new Set(sources.map((source) => source.id));
  for (const question of bank.questions) {
    if (!question.sourceId || !ids.has(question.sourceId)) return "draft";
  }
  return "approved";
}

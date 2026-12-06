/** Без цитаты ответ остаётся правилом. Черновик модели в этом случае не показывается. */
export function presentTutorAnswer(
  ruleText: string,
  modelDraft: string | null,
  citationIds: string[],
): string {
  const citations = citationIds.map((id) => id.trim()).filter(Boolean);
  if (citations.length === 0) return ruleText;
  const draft = modelDraft?.trim();
  if (!draft) return ruleText;
  return `${ruleText}\n\n${draft}`;
}

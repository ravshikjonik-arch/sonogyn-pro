import { wrapClinicalSupportBundle } from "@/lib/ai/safety";
import type { AgentArtifact, OrchestratorContext } from "@/lib/ai/types";
import {
  formatEvidenceSourcedChatReply,
  postValidateEvidenceAnswer,
} from "@/lib/ai/sonogyn-chat/evidence-answer-validate";
import { buildRetrievalConfigAsync } from "@/lib/evidence/retrieval-config";
import { synthesizeWithLlm } from "@/lib/evidence/synthesize-llm";
import { EVIDENCE_CORPUS_VERSION } from "@repo/evidence-corpus";
import { searchEvidenceUnified, synthesizeEvidenceAnswer } from "@repo/evidence-retrieval";

export async function runEvidenceRetrievalAgent(
  ctx: OrchestratorContext,
): Promise<AgentArtifact> {
  const query = ctx.evidenceQuery?.trim() ?? "";

  if (query.length < 2) {
    const bundle = wrapClinicalSupportBundle({
      summary: `SonoEvidence + слой «Доказательства и источники»: задайте clinical question или откройте /tools/refs/evidence-sources.`,
      findings: [],
      followUpSuggestions: [
        "Доказательства и источники (/tools/refs/evidence-sources) — КР, PubMed, ГРЛС, Новое.",
        "SonoEvidence (/tools/refs/evidence) — курируемая база.",
      ],
      additionalTestsSuggestions: [],
      citations: [
        { label: `Corpus ${EVIDENCE_CORPUS_VERSION}`, href: "/tools/refs/evidence" },
        { label: "Доказательства и источники", href: "/tools/refs/evidence-sources" },
      ],
    });
    return { agent: "evidence_retrieval", bundle, hypotheses: [], warnings: [] };
  }

  const config = await buildRetrievalConfigAsync();
  const searchResult = await searchEvidenceUnified(
    { query, limit: 8, preferHighEvidence: true, maxAgeYears: 10, corpusMode: "all" },
    { config },
  );

  // P0-4: prefer LLM synthesis when retrieval has hits; always post-validate.
  const answer =
    searchResult.records.length > 0
      ? await synthesizeWithLlm(query, searchResult, { translateToRussian: true, corpusMode: "all" })
      : synthesizeEvidenceAnswer(query, searchResult, { corpusMode: "all" });

  const drafted = formatEvidenceSourcedChatReply(answer);
  const validated = postValidateEvidenceAnswer(drafted, answer);
  const summary = validated.text;

  const bundle = wrapClinicalSupportBundle({
    summary,
    findings: answer.citations.slice(0, 5).map((c) => ({
      title: c.title,
      detail: c.abstract?.slice(0, 240) || c.journal || c.provider,
      evidenceGrade:
        c.evidenceLevel === "I" || c.evidenceLevel === "II"
          ? "high"
          : c.evidenceLevel === "III"
            ? "moderate"
            : "low",
    })),
    followUpSuggestions: answer.recommendations.slice(0, 3),
    additionalTestsSuggestions: [],
    citations: answer.citations.slice(0, 6).map((c) => ({
      label: c.title.slice(0, 80),
      href: c.url,
    })),
  });

  return {
    agent: "evidence_retrieval",
    bundle,
    hypotheses: answer.citations.slice(0, 3).map((c, index) => ({
      rank: index + 1,
      statement: c.title,
      confidence: c.relevanceScore,
      rationale: `${c.provider}${c.year ? ` · ${c.year}` : ""}`,
    })),
    warnings: [
      ...answer.contraindications.slice(0, 2),
      ...(validated.replaced ? ["Ответ скорректирован post-validate (цитаты/источники)."] : []),
      ...(answer.insufficient ? ["Недостаточно данных в retrieval."] : []),
    ],
  };
}

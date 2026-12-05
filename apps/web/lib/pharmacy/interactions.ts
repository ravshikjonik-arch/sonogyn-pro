import { searchGrls, type GrlsHit, type GrlsIndex } from "./grls-search";

export const NO_INTERACTION_SOURCE_STATUS = "no_interaction_source" as const;

export const NO_INTERACTION_SOURCE_MESSAGE =
  "Лицензированного корпуса взаимодействий в локальной базе нет. Совместимость не оценивается.";

export type InteractionCheck = {
  status: typeof NO_INTERACTION_SOURCE_STATUS;
  message: string;
  resolved: Array<{ query: string; hits: GrlsHit[] }>;
  disclaimer: string;
};

const DISCLAIMER =
  "Не является диагнозом и не является назначением. Клиническая рекомендация по сочетанию препаратов не формируется.";

/**
 * Resolves names to registration hits and stops.
 * An empty `drug_interactions` table is not a corpus: "не найдено" было бы ложным клиническим выводом.
 */
export function checkDrugInteractions(
  index: GrlsIndex,
  names: readonly string[],
  options: { today?: string; limitPerName?: number } = {},
): InteractionCheck {
  const limit = options.limitPerName ?? 5;
  const resolved = names.map((name) => {
    const query = name.trim().replace(/\s+/g, " ");
    const hits = query.length >= 2 ? searchGrls(index, query, { today: options.today, limit }) : [];
    return { query, hits };
  });
  return {
    status: NO_INTERACTION_SOURCE_STATUS,
    message: NO_INTERACTION_SOURCE_MESSAGE,
    resolved,
    disclaimer: DISCLAIMER,
  };
}

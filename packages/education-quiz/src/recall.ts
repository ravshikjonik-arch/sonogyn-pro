import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  type Card,
  type Grade,
  type RecordLogItem,
} from "ts-fsrs";

const scheduler = fsrs(generatorParameters({ enable_fuzz: false }));

export type SerializedCard = Omit<Card, "due" | "last_review"> & {
  due: string;
  last_review?: string | null;
};

/** Следующая дата повторения. Одинаковые входные данные дают одну дату: fuzz выключен. */
export function scheduleRecall(card: Card | null, rating: Grade, now: Date): RecordLogItem {
  const current: Card = card ?? createEmptyCard(now);
  return scheduler.next(current, now, rating);
}

export type RecallGrade = "again" | "good";

export function scheduleRecallGrade(card: Card | null, grade: RecallGrade, now: Date): RecordLogItem {
  return scheduleRecall(card, grade === "again" ? Rating.Again : Rating.Good, now);
}

export function serializeCard(card: Card): SerializedCard {
  return {
    ...card,
    due: card.due.toISOString(),
    last_review: card.last_review ? card.last_review.toISOString() : null,
  };
}

export function reviveCard(raw: SerializedCard): Card {
  return {
    ...raw,
    due: new Date(raw.due),
    last_review: raw.last_review ? new Date(raw.last_review) : undefined,
  };
}

export type CompetencyStat = {
  code: string;
  attempts: number;
  correct: number;
};

/** Компетенция слабая, если попыток достаточно и доля верных не выше порога. */
export function weakCompetencies(
  rows: CompetencyStat[],
  minAttempts = 2,
  maxRatio = 0.6,
): string[] {
  return rows
    .filter((row) => row.attempts >= minAttempts && row.correct / row.attempts <= maxRatio)
    .map((row) => row.code);
}

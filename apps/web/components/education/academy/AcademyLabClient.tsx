"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ACADEMY_ANATOMY,
  ACADEMY_ATTRIBUTION,
  ACADEMY_MATCH,
  ACADEMY_MCQ,
  ACADEMY_PATH,
  ACADEMY_SCENARIO,
  decideReview,
  missedScenarioChoices,
  presentTutorAnswer,
  reviveCard,
  scheduleRecallGrade,
  scoreMatch,
  serializeCard,
  stepScenario,
  type SerializedCard,
} from "@repo/education-quiz";

import { Button } from "@/components/ui/button";

const STORAGE_KEY = "sonogyn:academy-lab:v1";

type LabState = {
  doneSteps: string[];
  mcq: "unanswered" | "correct" | "incorrect";
  card: SerializedCard | null;
  scenarioNodeId: string;
  scenarioNotes: string[];
  scenarioChoices: string[];
  match: Record<string, string>;
  persistence: "browser" | "server" | "unknown";
};

const EMPTY: LabState = {
  doneSteps: [],
  mcq: "unanswered",
  card: null,
  scenarioNodeId: ACADEMY_SCENARIO.startId,
  scenarioNotes: [],
  scenarioChoices: [],
  match: {},
  persistence: "unknown",
};

function loadLocal(): LabState {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<LabState> | null;
    if (!raw) return EMPTY;
    return { ...EMPTY, ...raw, persistence: raw.persistence === "server" ? "server" : "browser" };
  } catch {
    return EMPTY;
  }
}

export function AcademyLabClient() {
  const [state, setState] = useState<LabState>(EMPTY);
  const [ready, setReady] = useState(false);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);
  const [reviewPending, setReviewPending] = useState(false);

  useEffect(() => {
    const local = loadLocal();
    setState(local);
    setReady(true);
    void (async () => {
      try {
        const response = await fetch("/api/education/learning-progress");
        if (!response.ok) return;
        const body = (await response.json()) as { persistence?: string; doneStepIds?: string[] };
        if (body.persistence !== "server" || !Array.isArray(body.doneStepIds)) return;
        setState((current) => ({ ...current, doneSteps: body.doneStepIds ?? [], persistence: "server" }));
      } catch {
        setState((current) => ({ ...current, persistence: "browser" }));
      }
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [ready, state]);

  const node = ACADEMY_SCENARIO.nodes.find((item) => item.id === state.scenarioNodeId) ?? ACADEMY_SCENARIO.nodes[0]!;
  const misses = missedScenarioChoices(state.scenarioChoices);
  const matchScore = scoreMatch(state.match);
  const card = useMemo(() => (state.card ? reviveCard(state.card) : null), [state.card]);
  const dueLabel = card
    ? card.due.toLocaleString("ru-RU", { timeZone: "Europe/Moscow", dateStyle: "medium", timeStyle: "short" })
    : null;
  const showMistake = state.mcq === "incorrect";
  const tutorLine = presentTutorAnswer(
    "Категорию считает калькулятор O-RADS. Этот текст рекомендацией не является.",
    null,
    [],
  );

  async function toggleStep(stepId: string) {
    const done = !state.doneSteps.includes(stepId);
    const doneSteps = done ? [...state.doneSteps, stepId] : state.doneSteps.filter((id) => id !== stepId);
    setState((current) => ({ ...current, doneSteps }));
    try {
      const response = await fetch("/api/education/learning-progress", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ stepId, done }),
      });
      if (!response.ok) return;
      const body = (await response.json()) as { persistence?: string };
      if (body.persistence === "server" || body.persistence === "browser") {
        setState((current) => ({ ...current, persistence: body.persistence as "server" | "browser" }));
      }
    } catch {
      setState((current) => ({ ...current, persistence: "browser" }));
    }
  }

  function answerMcq(index: number) {
    const correct = index === ACADEMY_MCQ.correctIndex;
    const scheduled = scheduleRecallGrade(card, correct ? "good" : "again", new Date());
    setState((current) => ({
      ...current,
      mcq: correct ? "correct" : "incorrect",
      card: serializeCard(scheduled.card),
    }));
  }

  function chooseScenario(choiceId: string) {
    const moved = stepScenario(node.id, choiceId);
    if (!moved) return;
    setState((current) => ({
      ...current,
      scenarioNodeId: moved.nextId,
      scenarioNotes: [...current.scenarioNotes, moved.note],
      scenarioChoices: [...current.scenarioChoices, choiceId],
    }));
  }

  async function askApproval() {
    setReviewPending(true);
    setReviewMessage(null);
    const local = decideReview({
      nextStatus: "approved",
      sourceId: ACADEMY_SCENARIO.sourceId,
      sourceStatus: ACADEMY_SCENARIO.sourceStatus,
    });
    try {
      const response = await fetch("/api/education/review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          nextStatus: "approved",
          sourceId: ACADEMY_SCENARIO.sourceId,
          sourceStatus: ACADEMY_SCENARIO.sourceStatus,
        }),
      });
      const body = (await response.json()) as { error?: string; ok?: boolean };
      if (!local.ok) {
        setReviewMessage(local.error);
        return;
      }
      if (!response.ok) {
        setReviewMessage(body.error ?? "Сервер отклонил утверждение.");
        return;
      }
      setReviewMessage("Сервер принял статус. Для этого черновика так быть не должно.");
    } catch {
      setReviewMessage(local.ok ? "Сеть недоступна." : local.error ?? "Черновик не утверждён.");
    } finally {
      setReviewPending(false);
    }
  }

  return (
    <div className="space-y-10">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Маршрут</h2>
        <p className="text-xs text-[var(--clinical-foreground-muted)]">
          {state.persistence === "server"
            ? "Шаги читаются с сервера, с вашей учётки."
            : "Шаги пока на этом устройстве. Таблица на сервере ещё не включена, чужие учётки их не видят."}
        </p>
        <ol className="space-y-3">
          {ACADEMY_PATH.map((step, index) => {
            const done = state.doneSteps.includes(step.id);
            return (
              <li key={step.id} className="rounded-lg border border-[var(--clinical-border)] p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">
                      {index + 1}. {step.title}
                    </p>
                    <p className="text-xs text-[var(--clinical-foreground-muted)]">{step.detail}</p>
                  </div>
                  <Button type="button" size="sm" variant={done ? "secondary" : "outline"} onClick={() => toggleStep(step.id)}>
                    {done ? "Отмечено" : "Отметить"}
                  </Button>
                </div>
                <Button variant="link" size="sm" className="h-auto px-0" asChild>
                  <Link href={step.href}>Открыть</Link>
                </Button>
              </li>
            );
          })}
        </ol>
      </section>

      <section id="mistakes" className="space-y-3">
        <h2 className="text-lg font-semibold">Вопрос</h2>
        <p className="text-xs text-[var(--clinical-foreground-muted)]">Статус: черновик. Источник ещё не проверен экспертом.</p>
        {showMistake ? (
          <p className="text-sm">Повтор ошибки: вопрос оставлен, потому что ответ был неверным.</p>
        ) : null}
        {state.mcq === "correct" ? (
          <p className="text-sm">Верно. В режиме повтора ошибок этого вопроса больше нет.</p>
        ) : (
          <div className="space-y-2">
            <p className="text-sm">{ACADEMY_MCQ.question}</p>
            {ACADEMY_MCQ.options.map((option, index) => (
              <Button key={option} type="button" variant="outline" className="h-auto w-full justify-start whitespace-normal text-left" onClick={() => answerMcq(index)}>
                {option}
              </Button>
            ))}
          </div>
        )}
        {state.mcq !== "unanswered" ? (
          <p className="text-sm text-[var(--clinical-foreground-muted)]">{ACADEMY_MCQ.explanation}</p>
        ) : null}
        {dueLabel ? (
          <p className="text-xs text-[var(--clinical-foreground-muted)]">Следующий показ: {dueLabel} (Москва)</p>
        ) : null}
        <p className="text-sm">{tutorLine}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Сценарий</h2>
        <p className="text-xs text-[var(--clinical-foreground-muted)]">Синтетический ход. Четыре узла. Статус: черновик.</p>
        <p className="text-sm">{node.prompt}</p>
        <div className="space-y-2">
          {node.choices.map((choice) => (
            <Button key={choice.id} type="button" variant="outline" className="h-auto w-full justify-start whitespace-normal text-left" onClick={() => chooseScenario(choice.id)}>
              {choice.label}
            </Button>
          ))}
        </div>
        {state.scenarioNotes.length > 0 ? (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {state.scenarioNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : null}
        {misses.length > 0 ? (
          <p className="text-sm">Разбор: пропущенных ходов — {misses.length}. Диагноз по ним не ставится.</p>
        ) : null}
        <Button type="button" variant="secondary" disabled={reviewPending} onClick={askApproval}>
          Попросить статус «проверено»
        </Button>
        {reviewMessage ? <p className="text-sm">{reviewMessage}</p> : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Сопоставление</h2>
        <p className="text-xs text-[var(--clinical-foreground-muted)]">{ACADEMY_MATCH.note}</p>
        {ACADEMY_MATCH.pairs.map((pair) => (
          <label key={pair.id} className="block space-y-1 text-sm">
            <span className="font-medium">{pair.left}</span>
            <select
              className="w-full rounded-md border border-[var(--clinical-border)] bg-transparent px-2 py-2"
              value={state.match[pair.id] ?? ""}
              onChange={(event) =>
                setState((current) => ({
                  ...current,
                  match: { ...current.match, [pair.id]: event.target.value },
                }))
              }
            >
              <option value="">Выберите описание</option>
              {ACADEMY_MATCH.pairs.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.right}
                </option>
              ))}
            </select>
          </label>
        ))}
        <p className="text-sm">
          Верно {matchScore.correct} из {matchScore.total}.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Таз, русские подписи</h2>
        <p className="rounded-lg border border-[var(--clinical-border)] p-3 text-sm">{ACADEMY_ATTRIBUTION.text}</p>
        <ul className="space-y-2 text-sm">
          {ACADEMY_ANATOMY.map((item) => (
            <li key={item.id} className="rounded-lg border border-[var(--clinical-border)] px-3 py-2">
              <span className="font-medium">{item.titleRu}</span>
              <span className="text-[var(--clinical-foreground-muted)]"> · {item.atlasEn} · текст SonoGyn</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

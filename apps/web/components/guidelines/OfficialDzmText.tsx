"use client";

import { useEffect, useRef, useState } from "react";

import { useOptionalVoiceReader } from "@/components/voice/VoiceReaderProvider";

type ReadyText = {
  kind: "ready";
  publishedAt: string;
  html: string;
  attachments: string[];
};

type LoadState = { kind: "loading" } | { kind: "error" } | ReadyText;

function fold(value: string): string {
  return value.toLowerCase().replaceAll("ё", "е");
}

function formatDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

export function OfficialDzmText({ guidelineId }: { guidelineId: string }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [needle, setNeedle] = useState("");
  const [findNote, setFindNote] = useState("");
  const [findTick, setFindTick] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);
  const voice = useOptionalVoiceReader();
  const topicId = "dzm-order";

  useEffect(() => {
    const controller = new AbortController();
    setState({ kind: "loading" });
    void (async () => {
      try {
        const response = await fetch(`/api/guidelines/dzm/${encodeURIComponent(guidelineId)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("upstream");
        const payload = (await response.json()) as {
          publishedAt?: string;
          html?: string;
          attachments?: string[];
        };
        if (!payload.html) throw new Error("empty");
        setState({
          kind: "ready",
          publishedAt: payload.publishedAt ?? "",
          html: payload.html,
          attachments: Array.isArray(payload.attachments) ? payload.attachments : [],
        });
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setState({ kind: "error" });
      }
    })();
    return () => controller.abort();
  }, [guidelineId]);

  useEffect(() => {
    if (findTick === 0 || state.kind !== "ready") return;
    const root = bodyRef.current;
    if (!root) return;
    root.querySelectorAll("[data-kr-hit]").forEach((node) => node.removeAttribute("data-kr-hit"));
    const query = fold(needle.trim());
    if (!query) return;
    const hit = [...root.querySelectorAll("p, li, td, th")].find((node) =>
      fold(node.textContent ?? "").includes(query),
    );
    if (!hit) return;
    hit.setAttribute("data-kr-hit", "1");
    hit.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [findTick, needle, state]);

  function findInText() {
    const root = bodyRef.current;
    if (!root) return;
    const query = fold(needle.trim());
    if (!query) {
      setFindNote("");
      return;
    }
    const hit = [...root.querySelectorAll("p, li, td, th")].find((node) =>
      fold(node.textContent ?? "").includes(query),
    );
    if (!hit) {
      setFindNote("В этом тексте такого фрагмента нет");
      return;
    }
    setFindNote("Фрагмент показан в тексте");
    setFindTick((value) => value + 1);
  }

  if (state.kind === "loading") {
    return <p className="text-sm text-[var(--clinical-foreground-muted)]">Открываю текст приказа…</p>;
  }

  if (state.kind === "error") {
    return (
      <p className="text-sm text-[var(--clinical-foreground-muted)]">
        Текст приказа сейчас не открылся. Обновите страницу через минуту.
      </p>
    );
  }

  const reading = voice?.isSpeaking && voice.activeTopicId === topicId;

  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--clinical-foreground-muted)]">
        {state.publishedAt ? `Дата публикации на mos.ru: ${formatDate(state.publishedAt)}. ` : ""}
        Статус у нас: требует юридической проверки.
      </p>
      <p className="text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
        Ниже текст этой страницы, который прислал каталог mos.ru. SonoGyn его не составляет. Если
        приложение лежит отдельным файлом, его текст сюда не вставлен. Это справочник, не юридическое
        заключение.
      </p>
      {voice?.supported ? (
        <button
          type="button"
          data-voice-ignore
          className="text-sm font-medium text-[var(--clinical-foreground)] underline underline-offset-2"
          onClick={() => {
            if (reading) {
              voice.stop();
              return;
            }
            const box = document.createElement("div");
            box.innerHTML = state.html;
            const plain = (box.innerText || "").replace(/\s+/g, " ").trim();
            voice.speakText(plain, "Текст приказа", topicId);
          }}
        >
          {reading ? "Стоп" : "Читать"}
        </button>
      ) : null}
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          findInText();
        }}
      >
        <label className="block min-w-0 flex-1 space-y-1">
          <span className="text-xs font-medium text-slate-950 dark:text-white">Найти в тексте</span>
          <input
            value={needle}
            onChange={(event) => setNeedle(event.target.value)}
            placeholder="Слово из приказа"
            className="w-full rounded-lg border border-[var(--clinical-border)] bg-white px-3 py-2 text-sm text-slate-950 dark:bg-slate-950 dark:text-white"
          />
        </label>
        <button
          type="submit"
          className="self-end rounded-lg border border-[var(--clinical-border)] px-3 py-2 text-sm font-medium text-slate-950 dark:text-white"
        >
          Показать
        </button>
      </form>
      {findNote ? <p className="text-xs text-[var(--clinical-foreground-muted)]">{findNote}</p> : null}
      <div
        ref={bodyRef}
        className="rounded-xl border border-[var(--clinical-border)] bg-white p-4 text-sm leading-relaxed text-slate-950 dark:bg-slate-950 dark:text-slate-100 [&_p]:my-2 [&_[data-kr-hit]]:bg-amber-100 dark:[&_[data-kr-hit]]:bg-amber-900/40"
        dangerouslySetInnerHTML={{ __html: state.html }}
      />
      <div className="rounded-xl border border-[var(--clinical-border)] px-3 py-3">
        <p className="text-sm font-medium text-[var(--clinical-foreground)]">Файлы на странице mos.ru</p>
        {state.attachments.length === 0 ? (
          <p className="mt-1 text-sm text-[var(--clinical-foreground-muted)]">На странице файлов не указано.</p>
        ) : (
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {state.attachments.map((name, index) => (
              <li key={`${name}-${index}`}>{name}</li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-[var(--clinical-foreground-muted)]">
          Содержимое этих файлов в программу не копировалось.
        </p>
      </div>
    </div>
  );
}

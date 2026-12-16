"use client";

import { useEffect, useRef, useState } from "react";

import { formatLawDate } from "./laws";

type ReadyText = {
  kind: "ready";
  redactionOn: string;
  portalStatus: string;
  portalNote: string;
  html: string;
};

type LoadState = { kind: "loading" } | { kind: "error" } | ReadyText;

function fold(value: string): string {
  return value.toLowerCase().replaceAll("ё", "е");
}

export function OfficialLawText({ lawId }: { lawId: string }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [needle, setNeedle] = useState("");
  const [findNote, setFindNote] = useState("");
  const [findTick, setFindTick] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setState({ kind: "loading" });
    setNeedle("");
    setFindNote("");

    fetch(`/api/laws/rf/${encodeURIComponent(lawId)}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("fail");
        return response.json() as Promise<unknown>;
      })
      .then((payload) => {
        if (!payload || typeof payload !== "object") throw new Error("fail");
        const html = (payload as { html?: unknown }).html;
        const redactionOn = (payload as { redactionOn?: unknown }).redactionOn;
        if (typeof html !== "string" || typeof redactionOn !== "string") throw new Error("fail");
        const portalStatus = (payload as { portalStatus?: unknown }).portalStatus;
        const portalNote = (payload as { portalNote?: unknown }).portalNote;
        setState({
          kind: "ready",
          html,
          redactionOn,
          portalStatus: typeof portalStatus === "string" ? portalStatus : "",
          portalNote: typeof portalNote === "string" ? portalNote : "",
        });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setState({ kind: "error" });
      });

    return () => controller.abort();
  }, [lawId]);

  useEffect(() => {
    if (findTick === 0 || state.kind !== "ready") return;
    const root = bodyRef.current;
    if (!root) return;
    root.querySelectorAll("[data-law-hit]").forEach((node) => node.removeAttribute("data-law-hit"));
    const query = fold(needle.trim());
    if (!query) return;
    const hit = [...root.querySelectorAll("p")].find((node) => fold(node.textContent ?? "").includes(query));
    if (!hit) return;
    hit.setAttribute("data-law-hit", "1");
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
    const hit = [...root.querySelectorAll("p")].find((node) => fold(node.textContent ?? "").includes(query));
    if (!hit) {
      setFindNote("В этом тексте такого фрагмента нет");
      return;
    }
    setFindNote("Фрагмент показан в тексте");
    setFindTick((value) => value + 1);
  }

  if (state.kind === "loading") {
    return <p className="mt-4 text-sm text-[var(--clinical-foreground-muted)]">Открываю текст закона…</p>;
  }

  if (state.kind === "error") {
    return (
      <p className="mt-4 text-sm text-[var(--clinical-foreground-muted)]">
        Текст портала сейчас не открылся. Карточка закона остаётся по ссылке ниже.
      </p>
    );
  }

  return (
    <div className="mt-4 space-y-3">
      <p className="text-sm text-[var(--clinical-foreground-muted)]">
        Редакция на портале от {formatLawDate(state.redactionOn)}.
        {state.portalStatus ? ` Статус на портале: ${state.portalStatus}.` : ""}
        {state.portalNote ? ` ${state.portalNote}.` : ""}
      </p>
      <p className="text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
        Слова ниже прислал официальный портал правовой информации. SonoGyn их не составляет. Это
        справочник, не юридическое заключение.
      </p>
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
            placeholder="Например, статья 20"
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
        className="max-h-[70vh] overflow-y-auto rounded-xl border border-[var(--clinical-border)] bg-white p-4 text-sm leading-relaxed text-slate-950 dark:bg-slate-950 dark:text-slate-100 [&_p]:my-2 [&_table]:my-3 [&_td]:border [&_td]:border-slate-200 [&_td]:p-2 [&_th]:border [&_th]:border-slate-200 [&_th]:p-2 [&_[data-law-hit]]:bg-amber-100 dark:[&_[data-law-hit]]:bg-amber-900/40"
        dangerouslySetInnerHTML={{ __html: state.html }}
      />
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";

import { useOptionalVoiceReader } from "@/components/voice/VoiceReaderProvider";
import { buildOfficialKrDocument } from "@/lib/guidelines/official-kr";

type Section = { title: string; html: string };

type ReadyText = {
  kind: "ready";
  publishDate: string;
  portalStatus: string;
  sections: Section[];
};

type LoadState = { kind: "loading" } | { kind: "error" } | ReadyText;

function fold(value: string): string {
  return value.toLowerCase().replaceAll("ё", "е");
}

function sectionSpeechText(title: string, html: string): string {
  const box = document.createElement("div");
  box.innerHTML = html;
  const body = (box.innerText || "").replace(/\s+/g, " ").trim();
  return body ? `${title}. ${body}` : title;
}

function formatDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  return `${match[3]}.${match[2]}.${match[1]}`;
}

export function OfficialKrText({
  guidelineId,
  rubricatorId,
}: {
  guidelineId: string;
  rubricatorId: string;
}) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [needle, setNeedle] = useState("");
  const [findNote, setFindNote] = useState("");
  const [findTick, setFindTick] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);
  const voice = useOptionalVoiceReader();

  useEffect(() => {
    const controller = new AbortController();
    setState({ kind: "loading" });
    setNeedle("");
    setFindNote("");

    const directUrl = `https://apicr.minzdrav.gov.ru/api.ashx?op=GetClinrec2&id=${encodeURIComponent(rubricatorId)}`;

    fetch(directUrl, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("direct");
        return buildOfficialKrDocument(rubricatorId, await response.json());
      })
      .catch(async (error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") throw error;
        const fallback = await fetch(`/api/guidelines/kr/${encodeURIComponent(guidelineId)}`, {
          signal: controller.signal,
        });
        if (!fallback.ok) throw new Error("fail");
        const payload = (await fallback.json()) as {
          publishDate?: unknown;
          portalStatus?: unknown;
          sections?: { title?: unknown; html?: unknown }[];
        };
        const sections = Array.isArray(payload.sections)
          ? payload.sections.flatMap((item) => {
              if (typeof item?.title !== "string" || typeof item.html !== "string" || !item.html.trim()) return [];
              return [{ title: item.title, html: item.html }];
            })
          : [];
        if (sections.length === 0) throw new Error("fail");
        return {
          rubricatorId,
          publishDate: typeof payload.publishDate === "string" ? payload.publishDate : "",
          portalStatus: typeof payload.portalStatus === "string" ? payload.portalStatus : "",
          sections,
        };
      })
      .then((doc) => {
        setState({
          kind: "ready",
          publishDate: doc.publishDate,
          portalStatus: doc.portalStatus,
          sections: doc.sections,
        });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setState({ kind: "error" });
      });

    return () => controller.abort();
  }, [guidelineId, rubricatorId]);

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
    return <p className="text-sm text-[var(--clinical-foreground-muted)]">Открываю текст рекомендации…</p>;
  }

  if (state.kind === "error") {
    return (
      <p className="text-sm text-[var(--clinical-foreground-muted)]">
        Текст рекомендации сейчас не открылся. Обновите страницу через минуту.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--clinical-foreground-muted)]">
        {state.publishDate ? `Дата на портале: ${formatDate(state.publishDate)}. ` : ""}
        {state.portalStatus ? `Статус на портале: ${state.portalStatus}.` : ""}
      </p>
      <p className="text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">
        Ниже весь текст, который прислал рубрикатор: не только титульный лист, а все разделы.
        SonoGyn их не составляет. Справочно, не диагноз.
      </p>
      {state.sections.length > 1 ? (
        <nav
          aria-label="Все разделы рекомендации"
          className="rounded-xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] px-3 py-3"
        >
          <p className="text-sm font-medium text-[var(--clinical-foreground)]">
            Все разделы ({state.sections.length})
          </p>
          {voice?.supported ? (
            <div className="mt-2 space-y-1" data-voice-ignore>
              <label className="flex flex-col gap-1 text-xs text-[var(--clinical-foreground-muted)]">
                Голос
                <select
                  className="h-9 rounded-lg border border-[var(--clinical-border)] bg-white px-2 text-sm text-slate-950 dark:bg-slate-950 dark:text-white"
                  value={voice.selectedVoice?.voiceURI ?? ""}
                  disabled={voice.isSpeaking || voice.voices.length === 0}
                  onChange={(event) => voice.setVoiceUri(event.target.value || null)}
                >
                  {voice.voices.length === 0 ? <option value="">Голос устройства</option> : null}
                  {voice.voices.map((item) => (
                    <option key={item.voiceURI} value={item.voiceURI}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
              <p>Читает голос этого устройства. Текст рекомендации с телефона не уходит.</p>
            </div>
          ) : null}
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
            {state.sections.map((section, index) => {
              const topicId = `kr-sec-${index}`;
              const reading = voice?.isSpeaking && voice.activeTopicId === topicId;
              return (
                <li key={`${section.title}-${index}`} className="flex flex-wrap items-baseline gap-2">
                  <a href={`#kr-sec-${index}`} className="text-[var(--clinical-primary)] underline underline-offset-2">
                    {section.title}
                  </a>
                  {voice?.supported ? (
                    <button
                      type="button"
                      data-voice-ignore
                      className="text-xs font-medium text-[var(--clinical-foreground)] underline underline-offset-2"
                      onClick={() => {
                        if (reading) {
                          voice.stop();
                          return;
                        }
                        voice.speakText(sectionSpeechText(section.title, section.html), section.title, topicId);
                      }}
                    >
                      {reading ? "Стоп" : "Читать"}
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </nav>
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
            placeholder="Слово из рекомендации"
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
        className="rounded-xl border border-[var(--clinical-border)] bg-white p-4 text-sm leading-relaxed text-slate-950 dark:bg-slate-950 dark:text-slate-100 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:text-sm [&_h3]:font-semibold [&_img]:my-3 [&_img]:max-w-full [&_li]:my-1 [&_p]:my-2 [&_table]:my-3 [&_table]:w-full [&_td]:border [&_td]:border-slate-200 [&_td]:p-2 [&_th]:border [&_th]:border-slate-200 [&_th]:p-2 [&_[data-kr-hit]]:bg-amber-100 dark:[&_[data-kr-hit]]:bg-amber-900/40"
      >
        {state.sections.map((section, index) => (
          <section key={`${section.title}-${index}`} id={`kr-sec-${index}`} className="scroll-mt-24">
            <h2>{section.title}</h2>
            <div dangerouslySetInnerHTML={{ __html: section.html }} />
          </section>
        ))}
      </div>
    </div>
  );
}

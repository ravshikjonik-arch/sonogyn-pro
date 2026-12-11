"use client";

import { useState } from "react";

type Status = "idle" | "done" | "error";

export function CopyProtocolButton({
  text,
  mode = "full",
}: {
  text: string;
  mode?: "full" | "text" | "button";
}) {
  const [status, setStatus] = useState<Status>("idle");

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  const label = status === "done" ? "Фраза скопирована" : "Скопировать для протокола";

  return (
    <div className={mode === "button" ? "space-y-1" : "mt-4 space-y-2"}>
      {mode === "button" ? null : (
        <p className="text-sm leading-relaxed text-[var(--clinical-foreground)]">{text}</p>
      )}
      {mode === "text" ? null : (
        <button
          type="button"
          onClick={() => void onCopy()}
          className="sg-focus-ring w-full rounded-full bg-[var(--clinical-primary)] px-4 py-3 text-sm font-semibold text-white outline-none"
        >
          {label}
        </button>
      )}
      <p role="status" className="text-xs text-[var(--clinical-foreground-muted)]">
        {status === "error"
          ? "Не удалось скопировать. Выделите фразу выше и скопируйте её вручную."
          : status === "done"
            ? "Фраза в буфере. Вставьте её в заключение протокола."
            : "Фраза справочная. Сторону допишите сами."}
      </p>
    </div>
  );
}

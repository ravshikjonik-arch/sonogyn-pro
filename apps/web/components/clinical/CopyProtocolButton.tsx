"use client";

import { useState } from "react";

type Status = "idle" | "done" | "error";

export function CopyProtocolButton({ text }: { text: string }) {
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
    <div className="mt-4 space-y-2">
      <p className="text-sm leading-relaxed text-[var(--clinical-foreground)]">{text}</p>
      <button
        type="button"
        onClick={() => void onCopy()}
        className="sg-focus-ring rounded-xl bg-[var(--clinical-primary)] px-4 py-2 text-sm font-semibold text-white outline-none"
      >
        {label}
      </button>
      <p role="status" className="text-xs text-[var(--clinical-foreground-muted)]">
        {status === "error"
          ? "Не удалось скопировать. Выделите фразу выше и скопируйте её вручную."
          : status === "done"
            ? "Фраза в буфере. Вставьте её в заключение протокола."
            : "Фраза справочная. Сторону яичника допишите сами."}
      </p>
    </div>
  );
}

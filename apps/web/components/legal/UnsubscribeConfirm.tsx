"use client";

import { useState, type FormEvent } from "react";

type Status = "idle" | "pending" | "done" | "error";

export function UnsubscribeConfirm({ token }: { token: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "pending" || status === "done") return;
    setStatus("pending");
    setMessage("");
    try {
      const response = await fetch("/api/mail/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setStatus("error");
        setMessage(body?.error || "Не получилось. Напишите на почту поддержки.");
        return;
      }
      setStatus("done");
      setMessage(
        "Готово. Письма о курсе и о шаге профиля, а также SMS и Telegram об этом, больше не придут. Письмо для входа останется.",
      );
    } catch {
      setStatus("error");
      setMessage("Нет связи. Попробуйте ещё раз или напишите на почту поддержки.");
    }
  }

  const label =
    status === "pending" ? "Сохраняем…" : status === "done" ? "Отписка сохранена" : "Отписаться";

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <button
        type="submit"
        disabled={status === "pending" || status === "done"}
        className="sg-focus-ring rounded-xl bg-[var(--clinical-primary)] px-4 py-2 text-sm font-semibold text-white outline-none disabled:opacity-60"
      >
        {label}
      </button>
      {message ? (
        <p role="status" className="text-[var(--clinical-foreground-muted)]">
          {message}
        </p>
      ) : (
        <p className="text-[var(--clinical-foreground-muted)]">
          Кнопка останавливает письма о курсе и о шаге профиля, а также SMS и Telegram об этом. Письмо
          для входа останется. Аккаунт не удаляется.
        </p>
      )}
    </form>
  );
}

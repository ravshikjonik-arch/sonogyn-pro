"use client";

import { useState, type FormEvent } from "react";

import { Input } from "@/components/ui/input";

import { pharmacyControlClass } from "./PharmacyChrome";

type Hit = {
  registrationNumber: string;
  tradeName: string;
  status: string;
  statusLabel: string;
};

type Result = {
  status: "no_interaction_source";
  message: string;
  disclaimer: string;
  resolved: Array<{ query: string; hits: Hit[] }>;
  pilotPhrases?: Array<{ query: string; tradeName: string; sentence: string }>;
  error?: string;
};

export function InteractionChecker() {
  const [names, setNames] = useState(["", ""]);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/pharmacy/interactions", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ names: names.map((name) => name.trim()).filter(Boolean) }),
      });
      const payload = (await response.json()) as Result;
      if (!response.ok) throw new Error(payload.error || "Проверка не выполнилась.");
      setResult(payload);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Проверка не выполнилась.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-4" aria-labelledby="pharmacy-interactions-title">
      <h2 id="pharmacy-interactions-title" className="text-xl font-black">
        Взаимодействия
      </h2>
      <p className="max-w-2xl text-sm text-[var(--clinical-foreground-muted)]">
        Названия сверяются с регистрационной выгрузкой. Корпуса взаимодействий в локальной базе нет, поэтому
        совместимость не оценивается.
      </p>
      <form className="space-y-3" onSubmit={onSubmit}>
        {names.map((name, index) => (
          <label key={index} className="block space-y-1 text-sm font-semibold">
            Препарат {index + 1}
            <Input
              value={name}
              aria-label={`Препарат ${index + 1}`}
              onChange={(event) =>
                setNames((current) => current.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))
              }
            />
          </label>
        ))}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={`${pharmacyControlClass} rounded-full border border-[var(--clinical-border)] px-3 py-1 text-sm font-semibold`}
            onClick={() => setNames((current) => [...current, ""].slice(0, 6))}
          >
            Ещё название
          </button>
          <button
            type="submit"
            className={`${pharmacyControlClass} rounded-full border border-[var(--clinical-primary)] bg-[var(--clinical-muted)] px-4 py-1 text-sm font-bold text-[var(--clinical-primary-deep)]`}
            disabled={loading}
          >
            {loading ? "Сверяем…" : "Сверить с локальной базой"}
          </button>
        </div>
      </form>
      {error ? <p className="text-sm font-semibold text-red-800 dark:text-red-200">{error}</p> : null}
      {result ? (
        <div aria-live="polite" className="space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
          <p className="text-sm font-bold">{result.message}</p>
          {result.pilotPhrases && result.pilotPhrases.length > 0 ? (
            <div className="min-w-0 max-w-[390px] space-y-2">
              <p className="text-sm font-bold">Фраза из пилотной таблицы</p>
              <ul className="space-y-2 text-sm">
                {result.pilotPhrases.map((phrase) => (
                  <li key={phrase.query} className="break-words [overflow-wrap:anywhere]">
                    <span className="font-semibold">{phrase.tradeName}</span>
                    <span className="mt-1 block">{phrase.sentence}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <p className="text-xs text-[var(--clinical-foreground-muted)]">Статус: {result.status}</p>
          <ul className="space-y-2 text-sm">
            {result.resolved.map((row) => (
              <li key={row.query}>
                <span className="font-semibold">{row.query}</span>
                {row.hits.length === 0 ? (
                  <span className="text-[var(--clinical-foreground-muted)]"> — в выгрузке нет</span>
                ) : (
                  <span className="[overflow-wrap:anywhere] text-[var(--clinical-foreground-muted)]">
                    {" "}
                    — {row.hits.map((hit) => `${hit.tradeName}, ${hit.registrationNumber}, ${hit.statusLabel}`).join("; ")}
                  </span>
                )}
              </li>
            ))}
          </ul>
          <p className="text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">{result.disclaimer}</p>
        </div>
      ) : null}
    </section>
  );
}

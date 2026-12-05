"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Input } from "@/components/ui/input";

import { pharmacyControlClass } from "./PharmacyChrome";

type Reply = {
  answer: string;
  refused: boolean;
  usedModel: boolean;
  colibriRestatement: string | null;
  disclaimer: string;
  source: { name: string; url: string; currencyDate: string; kind: string };
  clinicalEvidence: string;
  error?: string;
};

export function PharmacistPanel() {
  const params = useSearchParams();
  const [registrationNumber, setRegistrationNumber] = useState(params.get("registration") ?? "");
  const [tradeName, setTradeName] = useState(params.get("trade") ?? "");
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState<Reply | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setReply(null);
    try {
      const response = await fetch("/api/pharmacy/pharmacist", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          question,
          registrationNumber: registrationNumber.trim() || undefined,
          tradeName: tradeName.trim() || undefined,
        }),
      });
      const payload = (await response.json()) as Reply;
      if (!response.ok) throw new Error(payload.error || "Ответ не собран.");
      setReply(payload);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Ответ не собран.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-4" aria-labelledby="pharmacy-pharmacist-title">
      <h2 id="pharmacy-pharmacist-title" className="text-xl font-black">
        Фармацевт по карточке
      </h2>
      <p className="max-w-2xl text-sm text-[var(--clinical-foreground-muted)]">
        Ответ собирается из полей регистрационной выгрузки. Если дозы, механизма, беременности или взаимодействия в
        источнике нет, они не угадываются. Текст пациента сюда не отправляется.
      </p>
      <form className="space-y-3" onSubmit={onSubmit}>
        <label className="block space-y-1 text-sm font-semibold">
          Номер удостоверения
          <Input value={registrationNumber} aria-label="Номер удостоверения" onChange={(event) => setRegistrationNumber(event.target.value)} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          Торговое название
          <Input value={tradeName} aria-label="Торговое название" onChange={(event) => setTradeName(event.target.value)} />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          Вопрос
          <Input
            value={question}
            aria-label="Вопрос фармацевту"
            placeholder="До какой даты действует удостоверение?"
            onChange={(event) => setQuestion(event.target.value)}
          />
        </label>
        <button
          type="submit"
          className={`${pharmacyControlClass} rounded-full border border-[var(--clinical-primary)] bg-[var(--clinical-muted)] px-4 py-1 text-sm font-bold text-[var(--clinical-primary-deep)]`}
          disabled={loading}
        >
          {loading ? "Собираем ответ…" : "Спросить по карточке"}
        </button>
      </form>
      {error ? <p className="text-sm font-semibold text-red-800 dark:text-red-200">{error}</p> : null}
      {reply ? (
        <div aria-live="polite" className="space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{reply.answer}</p>
          <p className="text-xs text-[var(--clinical-foreground-muted)]">
            {reply.source.kind}. Клинические доказательства: {reply.clinicalEvidence}. Модель:{" "}
            {reply.usedModel ? "Colibri пересказал поля карточки" : "не вызывалась"}.
          </p>
          {reply.colibriRestatement ? (
            <p className="whitespace-pre-wrap text-sm text-[var(--clinical-foreground-muted)]">
              Пересказ Colibri по полям карточки: {reply.colibriRestatement}
            </p>
          ) : null}
          <p className="text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">{reply.disclaimer}</p>
        </div>
      ) : null}
    </section>
  );
}

"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Input } from "@/components/ui/input";

import { pharmacyControlClass } from "./PharmacyChrome";

type Candidate = {
  registrationNumber: string;
  tradeName: string;
  statusLabel: string;
  registeredOn: string;
  endsOn: string;
};

type Reply = {
  answer: string;
  disclaimer: string;
  candidates?: Candidate[];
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

  async function ask(nextRegistration = registrationNumber) {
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
          registrationNumber: nextRegistration.trim() || undefined,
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

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void ask();
  }

  function chooseCandidate(number: string) {
    setRegistrationNumber(number);
    void ask(number);
  }

  return (
    <section className="space-y-4" aria-labelledby="pharmacy-pharmacist-title">
      <h2 id="pharmacy-pharmacist-title" className="text-xl font-black">
        Фармацевт по карточке
      </h2>
      <p className="max-w-2xl text-sm text-[var(--clinical-foreground-muted)]">
        Ответ собирается из полей регистрационной выгрузки. Если название есть в пилотной таблице, цитируется только
        запрошенное поле этой таблицы с пометкой, что это не инструкция ГРЛС. Поля, которых нет в источнике, не
        угадываются. Текст пациента сюда не отправляется.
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
        <div aria-live="polite" className="min-w-0 space-y-3 rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4">
          <p className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">{reply.answer}</p>
          {reply.candidates && reply.candidates.length > 0 ? (
            <ul className="space-y-2">
              {reply.candidates.map((candidate) => (
                <li key={candidate.registrationNumber}>
                  <button
                    type="button"
                    className={`${pharmacyControlClass} w-full min-w-0 whitespace-normal break-words rounded-2xl border border-[var(--clinical-border)] bg-[var(--clinical-card)] px-3 py-2 text-left text-sm [overflow-wrap:anywhere]`}
                    disabled={loading}
                    onClick={() => chooseCandidate(candidate.registrationNumber)}
                  >
                    <span className="block font-bold [overflow-wrap:anywhere]">{candidate.registrationNumber}</span>
                    <span className="block">{candidate.tradeName}</span>
                    <span className="block text-xs text-[var(--clinical-foreground-muted)]">
                      {candidate.statusLabel}. Регистрация: {candidate.registeredOn || "в выгрузке не указана"}.
                      Окончание: {candidate.endsOn && candidate.endsOn !== "-" ? candidate.endsOn : "в выгрузке не указано"}.
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-xs leading-relaxed text-[var(--clinical-foreground-muted)]">{reply.disclaimer}</p>
        </div>
      ) : null}
    </section>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { useAuth } from "@/app/providers";
import { AuthMessage } from "@/components/auth/AuthScreenShell";
import { Button } from "@/components/ui/button";
import { postResendConfirmation, postSignIn } from "@/lib/auth/client-auth-api";
import { markSessionAnchorNow } from "@/lib/security/session-anchor";
import {
  EMAIL_NOT_CONFIRMED_MSG,
  requireOnlineForAuth,
  RESEND_CONFIRMATION_MSG,
  translateAuthError,
} from "@/lib/auth/translate-auth-error";
import { cn } from "@/lib/utils/cn";

type Mode = "login" | "register" | "pending";

const inputClass =
  "mt-1.5 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-sm text-white placeholder:text-violet-200/40 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-500/40";

type Props = {
  className?: string;
};

export function LandingAuthCard({ className }: Props) {
  const router = useRouter();
  const { refresh, user, ready } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [tone, setTone] = useState<"error" | "success">("error");
  const [loading, setLoading] = useState(false);

  if (ready && user) {
    return (
      <div
        id="join"
        className={cn(
          "rounded-2xl border border-violet-400/40 bg-[#12081f]/92 p-5 shadow-[0_0_48px_rgba(124,58,237,0.45)] backdrop-blur-xl",
          className,
        )}
      >
        <p className="text-[11px] font-black uppercase tracking-[0.16em] text-violet-300">SonoGyn Pro</p>
        <h2 className="mt-2 text-lg font-black text-white">Вы уже вошли</h2>
        <p className="mt-1 text-sm text-violet-100/70">Продолжите работу в кабинете.</p>
        <Button className="mt-4 w-full font-bold" asChild>
          <Link href="/app">В личный кабинет</Link>
        </Button>
      </div>
    );
  }

  async function onResend() {
    setMessage("");
    const online = requireOnlineForAuth();
    if (online) {
      setTone("error");
      setMessage(online);
      return;
    }
    const trimmed = email.trim();
    if (!trimmed) {
      setTone("error");
      setMessage("Укажите email для повторной отправки.");
      return;
    }
    setLoading(true);
    try {
      const res = await postResendConfirmation({ email: trimmed });
      if (!res.ok) {
        setTone("error");
        setMessage(translateAuthError(res.error) || "Не удалось отправить письмо.");
        return;
      }
      setTone("success");
      setMessage(res.message ?? RESEND_CONFIRMATION_MSG);
    } finally {
      setLoading(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage("");
    const online = requireOnlineForAuth();
    if (online) {
      setTone("error");
      setMessage(online);
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const res = await postSignIn({ email: email.trim(), password });
        if (!res.ok) {
          setTone("error");
          const err = translateAuthError(res.error) || "Не удалось войти";
          setMessage(err);
          if (/не подтвержд/i.test(err) || /email not confirmed/i.test(res.error ?? "")) {
            setMode("pending");
            setMessage(EMAIL_NOT_CONFIRMED_MSG);
          }
          return;
        }
        markSessionAnchorNow();
        await refresh();
        router.replace("/app");
        return;
      }

      if (mode === "pending") {
        await onResend();
        return;
      }

      setTone("error");
      setMessage("Регистрация приостановлена. Новые аккаунты не создаются.");
    } catch (err) {
      setTone("error");
      setMessage(err instanceof Error ? err.message : "Ошибка сети");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      id="join"
      className={cn(
        "rounded-2xl border border-violet-400/40 bg-[#12081f]/92 p-5 shadow-[0_0_56px_rgba(124,58,237,0.5)] backdrop-blur-xl ring-1 ring-violet-400/20",
        className,
      )}
    >
      <p className="text-[11px] font-black uppercase tracking-[0.16em] text-violet-300">
        Присоединяйтесь к SonoGyn Pro
      </p>
      <h2 className="mt-2 text-xl font-black leading-snug text-white">
        {mode === "pending" ? "Подтвердите email" : "Вход и регистрация"}
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-violet-100/70">
        {mode === "pending"
          ? "Откройте письмо SonoGyn Pro, нажмите ссылку, затем войдите. Проверьте папку «Спам»."
          : "Для врачей УЗИ и АГ. Новая регистрация приостановлена: база аккаунтов ещё вне России."}
      </p>

      {mode !== "pending" ? (
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-black/35 p-1">
          <button
            type="button"
            className={cn(
              "rounded-lg py-2 text-xs font-bold transition",
              mode === "login"
                ? "bg-[var(--clinical-primary)] text-white"
                : "text-violet-200/70 hover:text-white",
            )}
            onClick={() => {
              setMode("login");
              setMessage("");
            }}
          >
            Войти
          </button>
          <button
            type="button"
            className={cn(
              "rounded-lg py-2 text-xs font-bold transition",
              mode === "register"
                ? "bg-[var(--clinical-primary)] text-white"
                : "text-violet-200/70 hover:text-white",
            )}
            onClick={() => {
              setMode("register");
              setMessage("");
            }}
          >
            Регистрация
          </button>
        </div>
      ) : null}

      {mode === "register" ? (
        <div className="mt-4 space-y-3 text-sm text-violet-100/80">
          <p>
            Регистрация приостановлена: база аккаунтов ещё находится за пределами России (Supabase,
            регион eu-west-1). Новые данные врача здесь не собираются.
          </p>
          <Button type="button" variant="secondary" className="w-full font-bold" asChild>
            <Link href="/register">Почему регистрация закрыта</Link>
          </Button>
        </div>
      ) : (
      <form className="mt-4 space-y-3" onSubmit={(e) => void onSubmit(e)}>

        <label className="block">
          <span className="text-xs font-semibold text-violet-100/80">Эл. почта</span>
          <input
            className={inputClass}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="doctor@clinic.ru"
            autoComplete="email"
            required
          />
        </label>

        {mode !== "pending" ? (
          <label className="block">
            <span className="text-xs font-semibold text-violet-100/80">Пароль</span>
            <input
              className={inputClass}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              minLength={1}
              required
            />
          </label>
        ) : null}

        {message ? <AuthMessage message={message} tone={tone} /> : null}

        {mode === "pending" ? (
          <div className="space-y-2">
            <Button type="button" className="w-full font-bold" disabled={loading} onClick={() => void onResend()}>
              {loading ? "…" : "Отправить письмо снова"}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="w-full font-bold"
              onClick={() => {
                setMode("login");
                setMessage("После подтверждения email войдите с паролем.");
                setTone("success");
              }}
            >
              Перейти ко входу
            </Button>
          </div>
        ) : (
          <Button
            type="submit"
            className="w-full font-bold"
            disabled={loading || !ready}
          >
            {loading ? "…" : "Войти"}
          </Button>
        )}
      </form>
      )}

      <p className="mt-3 text-center text-[11px] text-violet-200/55">
        Полная форма:{" "}
        <Link href="/login" className="font-semibold text-violet-200 underline-offset-2 hover:underline">
          вход
        </Link>
        {" · "}
        <Link href="/register" className="font-semibold text-violet-200 underline-offset-2 hover:underline">
          регистрация закрыта
        </Link>
      </p>
    </div>
  );
}

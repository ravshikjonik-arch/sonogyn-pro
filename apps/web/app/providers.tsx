"use client";

import type { Session, SupabaseClient, User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { GuestDemoBootstrap } from "@/components/auth/GuestDemoBootstrap";
import { fetchAuthSession } from "@/lib/auth/client-auth-api";
import { createClient } from "@/utils/supabase/client";

const SupabaseContext = createContext<SupabaseClient | null>(null);

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  /** False until first session resolve (use for global splash). */
  ready: boolean;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function mapServerUser(raw: Record<string, unknown> | null): User | null {
  if (!raw?.id || typeof raw.id !== "string") return null;
  return raw as unknown as User;
}

function SupabaseEnvMissing() {
  if (process.env.NODE_ENV === "production") {
    return (
      <div className="min-h-screen bg-slate-100 px-6 py-16 text-slate-900">
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-300 bg-white p-8 shadow-lg">
          <h1 className="text-xl font-bold text-slate-950">Вход сейчас недоступен</h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-700">
            Напишите на <span className="font-semibold">support@sonogyn-pro.ru</span>. Мы починим подключение.
          </p>
        </div>
      </div>
    );
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { SupabaseEnvMissingDev } = require("./supabase-env-missing-dev") as typeof import("./supabase-env-missing-dev");
  return <SupabaseEnvMissingDev />;
}

function AuthStateInner({ children }: { children: ReactNode }) {
  const supabase = useSupabase();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    const { user: serverUser } = await fetchAuthSession();
    const mapped = mapServerUser(serverUser);
    setUser(mapped);

    if (mapped) {
      const { data } = await supabase.auth.getSession();
      if (data.session) return;
    }
  }, [supabase]);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const { user: serverUser } = await Promise.race([
          fetchAuthSession(),
          new Promise<{ user: null }>((resolve) => {
            setTimeout(() => resolve({ user: null }), 2500);
          }),
        ]);
        if (!mounted) return;
        setUser(mapServerUser(serverUser));
      } catch {
        if (!mounted) return;
        setUser(null);
      } finally {
        if (mounted) setReady(true);
      }
    }

    void load();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      setUser(next?.user ?? null);
      setReady(true);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase]);

  const session = useMemo<Session | null>(() => {
    if (!user) return null;
    return { user } as Session;
  }, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user,
      ready,
      refresh,
    }),
    [session, user, ready, refresh],
  );

  return (
    <AuthContext.Provider value={value}>
      <GuestDemoBootstrap />
      {children}
    </AuthContext.Provider>
  );
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => createClient(), []);

  if (!supabase) {
    return <SupabaseEnvMissing />;
  }

  return (
    <SupabaseContext.Provider value={supabase}>
      <AuthStateInner>{children}</AuthStateInner>
    </SupabaseContext.Provider>
  );
}

export function useSupabase() {
  const supabase = useContext(SupabaseContext);

  if (!supabase) {
    throw new Error("useSupabase must be used within SessionProvider");
  }

  return supabase;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within SessionProvider");
  }
  return ctx;
}

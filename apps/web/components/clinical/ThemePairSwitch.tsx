"use client";

import { useTheme } from "@/lib/theme/theme-provider";

/** Чёрный с золотом, либо белый — тогда шампань. */
export function ThemePairSwitch() {
  const { resolved, setMode } = useTheme();

  return (
    <div
      className="flex shrink-0 rounded-full border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-0.5"
      role="group"
      aria-label="Цвет сайта"
    >
      <button
        type="button"
        onClick={() => setMode("dark")}
        className={`rounded-full px-2.5 py-1 font-sans text-[12px] ${
          resolved === "dark"
            ? "bg-[linear-gradient(135deg,#E6CD9C_0%,#C9A96E_55%,#8F7448_100%)] text-[#0B0B0C]"
            : "text-[var(--clinical-foreground-muted)]"
        }`}
        aria-pressed={resolved === "dark"}
      >
        Чёрный
      </button>
      <button
        type="button"
        onClick={() => setMode("light")}
        className={`rounded-full px-2.5 py-1 font-sans text-[12px] ${
          resolved === "light"
            ? "bg-[linear-gradient(135deg,#E6CD9C_0%,#C9A96E_55%,#8F7448_100%)] text-[#0B0B0C]"
            : "text-[var(--clinical-foreground-muted)]"
        }`}
        aria-pressed={resolved === "light"}
      >
        Белый
      </button>
    </div>
  );
}

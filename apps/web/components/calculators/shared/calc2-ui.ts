/** Shared Calculator 2.0 classes — clinical tokens, readable in light and dark. */
export const calc2 = {
  main: "mx-auto max-w-2xl p-6 text-[var(--clinical-foreground)]",
  lead: "mt-1 text-sm leading-relaxed text-[var(--clinical-foreground-muted)]",
  muted: "text-[var(--clinical-foreground-muted)]",
  field:
    "mt-1 w-full rounded-md border border-[var(--clinical-border)] bg-[var(--clinical-surface)] px-2 py-1.5 text-[var(--clinical-foreground)] placeholder:text-[var(--clinical-foreground-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--clinical-ring)]",
  fieldBare:
    "rounded-md border border-[var(--clinical-border)] bg-[var(--clinical-surface)] px-2 py-1.5 text-sm text-[var(--clinical-foreground)] placeholder:text-[var(--clinical-foreground-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--clinical-ring)]",
  panel: "rounded-lg border border-[var(--clinical-border)] bg-[var(--clinical-card)] p-4",
  button:
    "mt-4 rounded-md bg-[var(--clinical-primary)] px-4 py-2 font-medium text-white hover:bg-[var(--clinical-primary-hover)] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--clinical-ring)]",
  buttonSm:
    "mt-2 rounded-md bg-[var(--clinical-primary)] px-3 py-1.5 text-sm font-medium text-white hover:bg-[var(--clinical-primary-hover)] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--clinical-ring)]",
  accent: "font-semibold text-[var(--clinical-primary-deep)]",
  value: "font-bold text-[var(--clinical-primary-deep)]",
  warn: "text-[var(--orads-amber-text)]",
  ok: "text-[var(--orads-emerald-text)]",
  row: "border-t border-[var(--clinical-border)]",
  tabOn: "rounded-md bg-[var(--clinical-primary)] px-3 py-1.5 text-sm font-medium text-white",
  tabOff:
    "rounded-md border border-[var(--clinical-border)] bg-[var(--clinical-card)] px-3 py-1.5 text-sm text-[var(--clinical-foreground)]",
  alert:
    "mb-3 rounded-md border border-[var(--orads-red-border)] bg-[var(--orads-red-bg)] px-3 py-2 text-sm font-semibold text-[var(--orads-red-text)]",
  score: "ml-auto shrink-0 whitespace-nowrap text-xs text-[var(--clinical-foreground-muted)]",
} as const;

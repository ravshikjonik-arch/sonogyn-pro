export type ThemeMode = "light" | "dark" | "system";

/** Primary key; `sonogyn_theme` — alias из product brief (boot читает оба). */
export const CLINICAL_THEME_STORAGE_KEY = "clinical-theme-mode";
export const SONOGYN_THEME_STORAGE_KEY = "sonogyn_theme";

/** Старые адреса /landing и /lp/*. Тема на них та же, что на всём сайте. */
export function isMarketingShellPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return pathname === "/landing" || pathname.startsWith("/lp/");
}

export function getSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/** system → тема устройства. Чёрный и белый (шампань) действуют на всём сайте. */
export function resolveClinicalTheme(
  mode: ThemeMode,
  _pathname: string | null | undefined,
): "light" | "dark" {
  if (mode === "dark") return "dark";
  if (mode === "light") return "light";
  return getSystemTheme();
}

/** Inline boot — до React, без FOUC (синхрон с ThemeProvider). */
export const THEME_BOOT_SCRIPT = `(function(){try{var m=localStorage.getItem("${SONOGYN_THEME_STORAGE_KEY}")||localStorage.getItem("${CLINICAL_THEME_STORAGE_KEY}");var sys=window.matchMedia("(prefers-color-scheme: dark)").matches;var d;if(m==="dark")d=true;else if(m==="light")d=false;else d=sys;document.documentElement.setAttribute("data-theme",d?"dark":"light");document.documentElement.classList.toggle("dark",d);if(m==="light"||m==="dark")document.documentElement.setAttribute("data-theme-forced",m);else document.documentElement.removeAttribute("data-theme-forced");}catch(e){}})();`;

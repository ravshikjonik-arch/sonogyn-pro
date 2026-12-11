"use client";

/** На боевом сайте баннер настройки не показывается и не попадает в скрипт страницы. */
export function AuthSetupBanner() {
  if (process.env.NODE_ENV === "production") return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { AuthSetupBannerDev } = require("./AuthSetupBannerDev") as typeof import("./AuthSetupBannerDev");
  return <AuthSetupBannerDev />;
}

import path from "node:path";
import { createRequire } from "node:module";

import type { NextConfig } from "next";

import { IA_V2_REDIRECTS } from "./lib/nav/ia-v2-redirects";

const requireFromWeb = createRequire(path.join(__dirname, "package.json"));

/**
 * Не импортируем `@ducanh2912/next-pwa` на верхнем уровне: при `next dev` Next
 * всё равно резолвит конфиг и тянет workbox → babel; при «разреженной» установке
 * pnpm часто сыпется MODULE_NOT_FOUND (`preset-modules`, `regenerator/visit.js`, …).
 * В development отдаём чистый nextConfig; PWA подключаем только для production build.
 */
type WithPWAFactory = (options: import("@ducanh2912/next-pwa").PluginOptions) => (config: NextConfig) => NextConfig;

function liveKitConnectExtra(): string {
  const raw = process.env.NEXT_PUBLIC_LIVEKIT_URL?.trim();
  if (!raw) return " wss://*.livekit.cloud https://*.livekit.cloud";
  try {
    const httpsOrigin = raw.startsWith("wss://")
      ? `https://${raw.slice("wss://".length).split("/")[0]}`
      : new URL(raw).origin;
    return ` ${raw} ${httpsOrigin} wss://*.livekit.cloud https://*.livekit.cloud`;
  } catch {
    return " wss://*.livekit.cloud https://*.livekit.cloud";
  }
}

/** Emergency CD proxy (SONOGYN_CUSTOM_DOMAIN_PROXY=1) may load assets from *.vercel.app. */
function isCustomDomainProxyEnvEnabled(): boolean {
  const v = process.env.SONOGYN_CUSTOM_DOMAIN_PROXY?.trim().toLowerCase();
  return v === "1" || v === "true";
}

function vercelAssetCsp(): string {
  if (!isCustomDomainProxyEnvEnabled()) return "";
  return " https://*.vercel.app";
}

function buildContentSecurityPolicy(): string {
  const isProd = process.env.NODE_ENV === "production";
  const vercelAssets = isProd ? vercelAssetCsp() : "";
  // Next inline theme/SW scripts still need 'unsafe-inline'. Drop 'unsafe-eval' in prod.
  const scriptSrc = isProd
    ? `script-src 'self' 'unsafe-inline' https://js.stripe.com https://challenges.cloudflare.com https://telegram.org https://www.googletagmanager.com https://www.google-analytics.com https://mc.yandex.ru https://yastatic.net${vercelAssets}`
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://challenges.cloudflare.com https://telegram.org https://www.googletagmanager.com https://www.google-analytics.com https://mc.yandex.ru https://yastatic.net";

  const parts = [
    "default-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    `font-src 'self' data:${vercelAssets}`,
    "worker-src 'self' blob:",
    `img-src 'self' data: https://*.supabase.co https://telegram.org https://*.telesco.pe https://*.yandex.ru https://yastatic.net blob:${vercelAssets}`,
    "media-src 'self' blob:",
    `connect-src 'self' https://*.supabase.co wss://*.supabase.co${supabaseConnectOriginExtra()}${liveKitConnectExtra()} https://*.google-analytics.com https://www.google-analytics.com https://*.googleapis.com https://*.firebaseio.com https://firebasestorage.googleapis.com https://*.ingest.sentry.io https://challenges.cloudflare.com https://*.yandex.ru${vercelAssets}`,
    scriptSrc,
    `style-src 'self' 'unsafe-inline'${vercelAssets}`,
    "frame-src 'self' https://js.stripe.com https://challenges.cloudflare.com https://oauth.telegram.org https://disk.yandex.ru https://*.yandex.ru",
  ];
  if (isProd) parts.push("upgrade-insecure-requests");
  return `${parts.join("; ")};`;
}

/**
 * Same-origin assets by default (custom domain SSR).
 * Only when emergency SONOGYN_CUSTOM_DOMAIN_PROXY=1 — optional prefix to *.vercel.app.
 */
function productionAssetPrefix(): string | undefined {
  if (process.env.VERCEL !== "1") return undefined;
  if (!isCustomDomainProxyEnvEnabled()) return undefined;

  const forced =
    process.env.SONOGYN_ASSET_PREFIX?.trim() || process.env.NEXT_PUBLIC_SONOGYN_ASSET_PREFIX?.trim();
  // A fixed asset host serves one deployment only; previews must load their own assets.
  if (forced && process.env.VERCEL_ENV === "production") return forced.replace(/\/$/, "");

  const raw = process.env.VERCEL_URL?.trim();
  if (!raw) return undefined;
  const host = raw.replace(/^https?:\/\//, "").split("/")[0];
  if (!host) return undefined;
  if (host.endsWith("sonogyn-pro.ru")) {
    const fallback = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
    if (fallback) return fallback.replace(/\/$/, "");
    return undefined;
  }
  return `https://${host}`;
}

function supabaseConnectOriginExtra(): string {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!raw) return "";
  try {
    return ` ${new URL(raw).origin}`;
  } catch {
    return "";
  }
}

const nextConfig: NextConfig = {
  // SECURITY: do not advertise Next.js in response headers
  poweredByHeader: false,
  /** Playwright / LAN dev hits 127.0.0.1 — without this, client chunks may not load in Next 16 dev. */
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  // Dynamic fs reads of these clones made one serverless trace include their .git packs and killed the 8 GB Vercel builder.
  outputFileTracingExcludes: {
    "*": [
      "../../Echo-Alpha/**",
      "../../FetalAgents/**",
      "../../Medical-Imaging-Diagnosis-Agent/**",
      "../../USTri/**",
      "../../awesome/**",
      "../../awesome-selfhosted/**",
      "app/api/ustri_inference/USTri/**",
    ],
  },
  /** Локальные book-паки в serverless trace (fallback, если нет Supabase bucket). */
  outputFileTracingIncludes: {
    "/api/ai/brain": [
      "../../packages/knowledge-engine/packs/**/*.json",
      "../../packages/knowledge-bus/src/lexicon/**/*.json",
    ],
    "/api/ai/lexicon/term": ["../../packages/knowledge-bus/src/lexicon/**/*.json"],
  },
  assetPrefix: productionAssetPrefix(),
  /** Custom domain also breaks optimized images (proxy bootstrap HTML + truncation); optimize on the asset host. */
  images: {
    formats: ["image/avif", "image/webp"],
    ...(productionAssetPrefix() ? { path: `${productionAssetPrefix()}/_next/image` } : {}),
  },
  transpilePackages: [
    "three",
    "@clinical/uterus",
    "@repo/ui",
    "@repo/clinical-3d",
    "@repo/nosology",
    "@repo/book-nosology-registry",
    "@repo/cervix-pathology-reference",
    "@repo/musa-framework",
    "@repo/fmf",
    "@repo/obstetric-engine",
    "@repo/medical-calculations",
    "@repo/contraception-engine",
    "@repo/report-engine",
    "@repo/education-quiz",
    "@repo/evidence-retrieval",
    "@repo/adnex-education",
    "@repo/types",
    "@repo/orads-us",
    "@repo/morphology-core",
    "@repo/medical-intelligence",
    "@repo/birads-us",
    "@repo/birads-mmg",
    "@repo/myoma-education",
  ],
  env: {
    // Phone/SMS: SMSRU/Twilio credentials enable phone; else AUTH_ALLOW_PHONE=true.
    // OAuth UI: default on when phone allowed; set NEXT_PUBLIC_AUTH_SOCIAL_ENABLED=false for rollback.
    NEXT_PUBLIC_AUTH_ALLOW_PHONE: (() => {
      const smsReady = Boolean(
        process.env.SMSRU_API_ID?.trim() || process.env.TWILIO_ACCOUNT_SID?.trim(),
      );
      if (smsReady) return "true";
      const raw = (process.env.AUTH_ALLOW_PHONE ?? "").trim().toLowerCase();
      if (raw === "true" || raw === "1" || raw === "yes") return "true";
      return "false";
    })(),
    NEXT_PUBLIC_AUTH_EMAIL_ONLY: (() => {
      const smsReady = Boolean(
        process.env.SMSRU_API_ID?.trim() || process.env.TWILIO_ACCOUNT_SID?.trim(),
      );
      if (smsReady) return "false";
      const raw = (process.env.AUTH_ALLOW_PHONE ?? "").trim().toLowerCase();
      if (raw === "true" || raw === "1" || raw === "yes") return "false";
      return "true";
    })(),
    NEXT_PUBLIC_AUTH_PILOT_CLOSED: "false",
    NEXT_PUBLIC_AUTH_SOCIAL_ENABLED:
      process.env.NEXT_PUBLIC_AUTH_SOCIAL_ENABLED === "true"
        ? "true"
        : process.env.NEXT_PUBLIC_AUTH_SOCIAL_ENABLED === "false"
          ? "false"
          : "true",
    // Google Sign-In disabled (199-FZ / product policy).
    NEXT_PUBLIC_AUTH_GOOGLE_OAUTH_ENABLED: "false",
    NEXT_PUBLIC_SUPABASE_REDIRECT_URL:
      process.env.NEXT_PUBLIC_SUPABASE_REDIRECT_URL?.trim() || "/auth/callback",
    NEXT_PUBLIC_OPEN_ACCESS_FULL:
      process.env.NEXT_PUBLIC_OPEN_ACCESS_FULL === "false" || process.env.OPEN_ACCESS_FULL === "false"
        ? "false"
        : "true",
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "@react-three/drei"],
    webpackMemoryOptimizations: true,
    webpackBuildWorker: true,
    /** Server Actions only; AI assist Route Handlers rely on client JPEG compress. */
    serverActions: {
      bodySizeLimit: "8mb",
    },
  },
  webpack: (config, { dev }) => {
    if (config.cache && !dev) {
      config.cache = Object.freeze({ type: "memory" });
    }
    config.module ??= { rules: [] };
    config.module.rules ??= [];
    config.module.rules.push({
      test: /\.md$/i,
      type: "asset/source",
    });
    const clinical3dSrc = path.join(__dirname, "../../packages/clinical-3d/src");
    const packagesRoot = path.join(__dirname, "../../packages");
    config.resolve ??= {};
    config.resolve.extensionAlias = {
      ...(config.resolve.extensionAlias ?? {}),
      ".js": [".ts", ".tsx", ".js"],
      ".mjs": [".mts", ".mjs"],
    };
    const servicesRoot = path.join(__dirname, "../../services");
    const medicalKnowledge = path.join(__dirname, "../../medical-knowledge");
    config.resolve.alias = {
      ...config.resolve.alias,
      "@repo/obstetric-expert-services": servicesRoot,
      "@medical-knowledge": path.join(medicalKnowledge, "index.ts"),
      "@repo/medical-calculations": path.join(packagesRoot, "medical-calculations/src/index.ts"),
      "@repo/report-engine": path.join(packagesRoot, "report-engine/src/index.ts"),
      "@repo/education-quiz": path.join(packagesRoot, "education-quiz/src/index.ts"),
      "@repo/evidence-retrieval": path.join(packagesRoot, "evidence-retrieval/src/index.ts"),
      "@repo/types": path.join(packagesRoot, "types/src/index.ts"),
      "@repo/birads-us": path.join(packagesRoot, "birads-us/src/index.ts"),
      "@repo/birads-mmg": path.join(packagesRoot, "birads-mmg/src/index.ts"),
      // Явные subpath для Vercel/webpack (wildcard exports из package.json не всегда резолвятся)
      "@repo/clinical-3d/organs/ovary": path.join(clinical3dSrc, "organs/ovary/index.ts"),
      "@repo/clinical-3d/shared/locale": path.join(clinical3dSrc, "shared/locale.ts"),
    };
    // pnpm hoists jay-peg at repo root; @react-pdf/image resolves from apps/web
    try {
      const jayPeg = requireFromWeb.resolve("jay-peg");
      config.resolve.alias = { ...config.resolve.alias, "jay-peg": jayPeg };
    } catch {
      /* optional peer of @react-pdf — pages without PDF export still work */
    }
    return config;
  },
  async rewrites() {
    // Copyright B+: do not proxy book atlas images from Supabase public buckets.
    return [];
  },
  async redirects() {
    // Marketing canon is `/` (landing). Old bookmarks `/landing` → 301 home marketing.
    // Dev auto-login still handled in `app/page.tsx` before the landing render.
    return [
      { source: "/landing", destination: "/", permanent: true as const },
      { source: "/landing/:path*", destination: "/", permanent: true as const },
      ...IA_V2_REDIRECTS,
    ];
  },
  async headers() {
    const headers = [
      { key: "X-DNS-Prefetch-Control", value: "on" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(self), microphone=(self), geolocation=()",
      },
      {
        key: "Content-Security-Policy",
        value: buildContentSecurityPolicy(),
      },
    ];

    if (process.env.NODE_ENV === "production") {
      headers.push({
        key: "Strict-Transport-Security",
        value: "max-age=63072000; includeSubDomains; preload",
      });
    }

    const timingAllowOrigin = [{ key: "Timing-Allow-Origin", value: "*" }];

    return [
      {
        source: "/(.*)",
        headers,
      },
      { source: "/_next/static/:path*", headers: timingAllowOrigin },
      { source: "/_next/image", headers: timingAllowOrigin },
      { source: "/icons/:path*", headers: timingAllowOrigin },
      { source: "/marketing/:path*", headers: timingAllowOrigin },
    ];
  },
};

export default ((): NextConfig => {
  const base =
    process.env.NODE_ENV === "development"
      ? nextConfig
      : (() => {
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const { buildPwaPluginOptions } = requireFromWeb("./lib/pwa/build-plugin-options.cjs") as {
            buildPwaPluginOptions: () => import("@ducanh2912/next-pwa").PluginOptions;
          };
          const withPWAInit = requireFromWeb("@ducanh2912/next-pwa").default as WithPWAFactory;
          const withPWA = withPWAInit(buildPwaPluginOptions());
          return withPWA(nextConfig);
        })();

  return wrapSentryConfig(base);
})();

function wrapSentryConfig(config: NextConfig): NextConfig {
  const flag = process.env.SENTRY_ENABLED?.trim().toLowerCase();
  if (flag === "0" || flag === "false" || flag === "off") return config;
  const dsn = process.env.SENTRY_DSN?.trim() || process.env.NEXT_PUBLIC_SENTRY_DSN?.trim();
  if (!dsn) return config;

  const hasAuthToken = Boolean(process.env.SENTRY_AUTH_TOKEN?.trim());

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { withSentryConfig } = require("@sentry/nextjs") as {
    withSentryConfig: (cfg: NextConfig, opts: Record<string, unknown>) => NextConfig;
  };

  return withSentryConfig(config, {
    org: process.env.SENTRY_ORG,
    project: process.env.SENTRY_PROJECT,
    authToken: process.env.SENTRY_AUTH_TOKEN,
    silent: !process.env.CI,
    widenClientFileUpload: hasAuthToken,
    hideSourceMaps: true,
    disableLogger: true,
    automaticVercelMonitors: false,
    release: {
      name: process.env.SENTRY_RELEASE ?? process.env.VERCEL_GIT_COMMIT_SHA,
    },
    sourcemaps: {
      disable: !hasAuthToken,
      deleteSourcemapsAfterUpload: true,
    },
  });
}

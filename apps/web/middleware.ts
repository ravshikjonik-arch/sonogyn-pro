import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/utils/supabase/middleware";
import { isDevSkipAuthEnabled, isFullOpenAccessEnabled } from "@/lib/auth/dev-account";
import {
  COPYRIGHT_SAFE_LANDING,
  isCopyrightLockedAsset,
  isCopyrightLockedRoute,
} from "@/lib/copyright/book-content-gate";
import { needsPhoneVerification } from "@/lib/auth/phone-verified";
import { defaultPostAuthPath } from "@/lib/nav/post-auth-landing";
import { safeInternalPath } from "@/lib/nav/safe-redirect";
import { resolveCorsHeaders } from "@/lib/security/cors";
import { smsSendEdgeRateLimit } from "@/lib/security/edge-sms-rate-limit";
import { shouldBlockSuspiciousApiBot } from "@/lib/security/bot-detection";
import { assertProductionSecretsConfigured } from "@/lib/security/production-secrets";
import { getClinicalRole, roleMeetsMinimum } from "@/lib/security/require-clinical-role";
import {
  CUSTOM_DOMAIN_CANONICAL_ORIGIN,
  customDomainCorsOrigin,
  isSonogynCustomDomainHost,
  shouldNoindexHost,
} from "@/lib/shell/custom-domain";
import { proxyCustomDomainDocument } from "@/lib/shell/custom-domain-proxy";

assertProductionSecretsConfigured();

const roots = [
  "/app",
  "/home",
  "/feed",
  "/ai",
  "/tools",
  "/calculators",
  "/cases",
  "/community",
  "/library",
  "/profile",
  "/dashboard",
  "/workspace",
  "/mockups",
  "/uterus-3d",
  "/breast-3d",
  "/ovary-atlas",
  "/paywall",
  "/admin",
  "/author",
  "/patients",
  "/reference",
  "/nosologies",
  "/guidelines",
  "/evidence",
  "/assistant",
  "/voice-reader",
  "/idea-deep-endometriosis",
  "/musa",
  "/demo",
];

/**
 * Soft-gate: клинический shell открыт без логина.
 * PHI / профиль / PRO / admin / author — только после входа.
 */
const AUTH_REQUIRED_PREFIXES = [
  "/patients",
  "/profile",
  "/admin",
  "/author",
  "/paywall",
  "/dashboard",
] as const;

/** Legacy whitelist (остаётся для совместимости; soft-gate шире). */
const PUBLIC_WITHIN_PROTECTED = [
  "/app",
  "/home",
  "/tools",
  "/calculators",
  "/ai",
  "/assistant",
  "/library",
  "/feed",
  "/cases",
  "/community",
  "/mockups",
  "/uterus-3d",
  "/breast-3d",
  "/ovary-atlas",
  "/reference",
  "/nosologies",
  "/guidelines",
  "/evidence",
  "/workspace",
  "/voice-reader",
  "/idea-deep-endometriosis",
  "/musa",
  "/demo",
  "/calculators/elastography",
  "/calculators/bi-rads",
  "/calculators/ti-rads",
  "/tools/calc/rads/o-rads",
  "/tools/calc/rads/iota",
  "/tools/calc/rads/bi-rads",
  "/tools/calc/rads/ln-rads",
  "/tools/calc/rads/ti-rads",
  "/tools/adjunct/ti-rads",
  "/tools/calc/gyn/elastography",
  "/tools/calc/gyn/cervical-intelligence",
];

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function isAuthRequiredPath(pathname: string): boolean {
  // Hybrid open-access: калькуляторы/кабинет без логина, но PHI/профиль/биллинг — всегда с сессией.
  return AUTH_REQUIRED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

function isPublicWithinProtected(pathname: string): boolean {
  if (isAuthRequiredPath(pathname)) return false;
  return PUBLIC_WITHIN_PROTECTED.some((prefix) => matchesPrefix(pathname, prefix));
}

function redirectWithSessionCookies(request: NextRequest, response: NextResponse, pathname: string, search = "") {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = search;
  const redirectResponse = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  applySecurityHeaders(redirectResponse, request.headers.get("host"));
  return redirectResponse;
}

function applySecurityHeaders(response: NextResponse, host?: string | null): void {
  // Базовые заголовки и CSP централизованно заданы в next.config.ts (headers()).
  // Здесь дублируем минимум для middleware-ответов (redirect/429/403), где конфиг
  // не всегда применяется. Значения согласованы с next.config (X-Frame-Options: DENY).
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Frame-Options", "DENY");
  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  }
  if (shouldNoindexHost(host)) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
}

function applyCorsHeaders(response: NextResponse, corsHeaders: Record<string, string> | null): void {
  if (!corsHeaders) return;
  for (const [k, v] of Object.entries(corsHeaders)) response.headers.set(k, v);
}

/**
 * Страница на *.vercel.app читается загрузчиком с sonogyn-pro.ru — только им, не любым сайтом.
 * Фиксированное значение, а не отражение Origin: ответ кэшируется на CDN, а Next перезаписывает Vary.
 */
function allowCrossOriginDocumentRead(response: NextResponse): void {
  if (!response.headers.has("Access-Control-Allow-Origin")) {
    response.headers.set("Access-Control-Allow-Origin", CUSTOM_DOMAIN_CANONICAL_ORIGIN);
  }
  response.headers.set(
    "Access-Control-Expose-Headers",
    "RSC, Next-Router-State-Tree, Next-Url, Content-Type, Vary",
  );
}

export default async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const host = request.headers.get("host");

  if (pathname === "/tools/o-rads") {
    const url = request.nextUrl.clone();
    url.pathname = "/tools/calc/rads/o-rads";
    return NextResponse.redirect(url);
  }

  if (shouldNoindexHost(host) && (pathname === "/robots.txt" || pathname === "/sitemap.xml")) {
    const isSitemap = pathname === "/sitemap.xml";
    const body = isSitemap
      ? `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`
      : "User-agent: *\nDisallow: /\n";
    return new NextResponse(body, {
      headers: {
        "Content-Type": isSitemap ? "application/xml; charset=utf-8" : "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex, nofollow",
        "Cache-Control": "no-store",
      },
    });
  }

  // Book scans / PDF / atlas galleries — not for end users (engines stay internal).
  if (isCopyrightLockedAsset(pathname)) {
    const blocked = new NextResponse("Not Found", { status: 404 });
    applySecurityHeaders(blocked, request.headers.get("host"));
    return blocked;
  }
  if (isCopyrightLockedRoute(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = COPYRIGHT_SAFE_LANDING;
    url.search = "";
    const redirect = NextResponse.redirect(url);
    applySecurityHeaders(redirect, request.headers.get("host"));
    return redirect;
  }

  if (
    request.method === "OPTIONS" &&
    !pathname.startsWith("/api/") &&
    request.headers.get("access-control-request-method")
  ) {
    const origin = customDomainCorsOrigin(request.headers.get("origin"));
    const preflight = new NextResponse(null, { status: origin ? 204 : 403 });
    preflight.headers.set("Vary", "Origin");
    if (!origin) {
      applySecurityHeaders(preflight, request.headers.get("host"));
      return preflight;
    }
    preflight.headers.set("Access-Control-Allow-Origin", origin);
    preflight.headers.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    preflight.headers.set(
      "Access-Control-Allow-Headers",
      request.headers.get("access-control-request-headers") ??
        "RSC, Next-Router-Prefetch, Next-Router-State-Tree, Next-Url, Accept",
    );
    preflight.headers.set("Access-Control-Max-Age", "86400");
    applySecurityHeaders(preflight, request.headers.get("host"));
    return preflight;
  }

  const proxied = await proxyCustomDomainDocument(request);
  if (proxied) {
    applySecurityHeaders(proxied, request.headers.get("host"));
    return proxied;
  }

  if (pathname.startsWith("/api/")) {
    const corsHeaders = resolveCorsHeaders(request);

    // Preflight: отвечаем сразу, без сессии/rate-limit.
    if (request.method === "OPTIONS") {
      const preflight = new NextResponse(null, { status: corsHeaders ? 204 : 403 });
      if (corsHeaders) {
        for (const [k, v] of Object.entries(corsHeaders)) preflight.headers.set(k, v);
      }
      applySecurityHeaders(preflight, request.headers.get("host"));
      return preflight;
    }

    if (process.env.NODE_ENV === "production") {
      if (
        pathname.startsWith("/api/debug") ||
        pathname.startsWith("/api/auth/dev-login") ||
        pathname.startsWith("/api/e2e")
      ) {
        const res = NextResponse.json({ error: "Not found" }, { status: 404 });
        applySecurityHeaders(res, request.headers.get("host"));
        applyCorsHeaders(res, corsHeaders);
        return res;
      }
    }

    if (pathname.startsWith("/api/auth/send-code") || pathname.startsWith("/api/auth/verify-code")) {
      // Rate limit в Route Handler + Redis/KV (см. verification-rate-limit.ts).
      // Edge middleware не держит in-memory counters между cold starts на Vercel.
    }

    const isSmsSendApi =
      (pathname === "/api/auth/sms/send" || pathname === "/api/auth/phone/send-otp") &&
      request.method === "POST";
    if (isSmsSendApi) {
      const rl = await smsSendEdgeRateLimit(request);
      if (!rl.ok) {
        const res = NextResponse.json(
          { error: "Слишком много запросов. Подождите минуту.", retryAfterSec: rl.retryAfterSec },
          { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
        );
        applySecurityHeaders(res, request.headers.get("host"));
        applyCorsHeaders(res, corsHeaders);
        return res;
      }
    }

    if (shouldBlockSuspiciousApiBot(request)) {
      const res = NextResponse.json({ error: "Forbidden" }, { status: 403 });
      applySecurityHeaders(res, request.headers.get("host"));
      applyCorsHeaders(res, corsHeaders);
      return res;
    }

    const { response } = await updateSession(request).catch(() => ({
      response: NextResponse.next({ request }),
    }));
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    response.headers.set("Pragma", "no-cache");
    applySecurityHeaders(response, request.headers.get("host"));
    applyCorsHeaders(response, corsHeaders);
    return response;
  }

  const isProtectedRoute = roots.some((root) => pathname === root || pathname.startsWith(`${root}/`));
  const skipAuthRoundTrip =
    request.method === "GET" &&
    pathname !== "/login" &&
    pathname !== "/register" &&
    pathname !== "/verify-phone" &&
    (!isProtectedRoute || isPublicWithinProtected(pathname));

  // Public cabinet HTML hydrates session on the client. Skipping Supabase here
  // avoids a 8–10s TTFB and a stalled chunked body on the custom domain.
  if (skipAuthRoundTrip) {
    const response = NextResponse.next({ request });
    applySecurityHeaders(response, request.headers.get("host"));
    allowCrossOriginDocumentRead(response);
    if (
      process.env.VERCEL === "1" &&
      isSonogynCustomDomainHost(request.headers.get("host")) &&
      (pathname === "/home" || pathname === "/home/")
    ) {
      response.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300, no-transform");
    } else if (isPublicWithinProtected(pathname)) {
      response.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
    }
    return response;
  }

  const { supabase, response } = await updateSession(request);
  applySecurityHeaders(response, request.headers.get("host"));

  if (pathname === "/verify-phone") {
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("Pragma", "no-cache");

    if (isDevSkipAuthEnabled()) {
      return response;
    }

    const {
      data: { user: verifyUser },
    } = await supabase.auth.getUser();

    if (!verifyUser) {
      const loginSearch = new URLSearchParams({ redirectedFrom: "/verify-phone" });
      return redirectWithSessionCookies(request, response, "/login", loginSearch.toString());
    }

    if (!needsPhoneVerification(verifyUser)) {
      const dest = safeInternalPath(request.nextUrl.searchParams.get("redirectedFrom"), "/profile/dashboard");
      return redirectWithSessionCookies(request, response, dest);
    }

    return response;
  }

  if (pathname === "/login" || pathname === "/register") {
    // Open cabinet: калькуляторы без входа, но /login и /register всегда доступны (email / Telegram).
    if (!isDevSkipAuthEnabled()) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const redirectedFrom = request.nextUrl.searchParams.get("redirectedFrom");
        if (needsPhoneVerification(user)) {
          const verifySearch = new URLSearchParams({
            redirectedFrom: safeInternalPath(redirectedFrom, "/profile/dashboard"),
          });
          return redirectWithSessionCookies(
            request,
            response,
            "/verify-phone",
            verifySearch.toString(),
          );
        }
        const dest = safeInternalPath(redirectedFrom, defaultPostAuthPath());
        return redirectWithSessionCookies(request, response, dest);
      }
    }
    return response;
  }

  if (isProtectedRoute) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    response.headers.set("Pragma", "no-cache");
  }

  if (!isProtectedRoute || isPublicWithinProtected(pathname)) {
    return response;
  }

  // Open-access: публичные клинические маршруты без логина; AUTH_REQUIRED_* всё равно требуют сессию.
  if (isDevSkipAuthEnabled() || (isFullOpenAccessEnabled() && !isAuthRequiredPath(pathname))) {
    return response;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    if (needsPhoneVerification(user)) {
      const verifySearch = new URLSearchParams({ redirectedFrom: pathname });
      return redirectWithSessionCookies(request, response, "/verify-phone", verifySearch.toString());
    }

    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      const role = await getClinicalRole(supabase, user.id);
      if (!role || !roleMeetsMinimum(role, "admin")) {
        const denyUrl = request.nextUrl.clone();
        denyUrl.pathname = "/cases";
        denyUrl.search = "";
        const denyResponse = NextResponse.redirect(denyUrl);
        response.cookies.getAll().forEach((cookie) => {
          denyResponse.cookies.set(cookie);
        });
        return denyResponse;
      }
    }
    if (pathname === "/author" || pathname.startsWith("/author/")) {
      const role = await getClinicalRole(supabase, user.id);
      if (!role || (role !== "author" && role !== "admin")) {
        const denyUrl = request.nextUrl.clone();
        denyUrl.pathname = "/cases";
        denyUrl.search = "";
        const denyResponse = NextResponse.redirect(denyUrl);
        response.cookies.getAll().forEach((cookie) => {
          denyResponse.cookies.set(cookie);
        });
        return denyResponse;
      }
    }
    return response;
  }

  const loginSearch = new URLSearchParams({ redirectedFrom: pathname });
  return redirectWithSessionCookies(request, response, "/login", loginSearch.toString());
}

export const config = {
  matcher: [
    "/",
    "/api/:path*",
    "/login",
    "/register",
    "/verify-phone",
    "/app",
    "/app/:path*",
    "/home",
    "/home/:path*",
    "/feed",
    "/feed/:path*",
    "/tools",
    "/tools/:path*",
    "/ai",
    "/ai/:path*",
    "/calculators",
    "/calculators/:path*",
    "/cases",
    "/community",
    "/community/:path*",
    "/cases/:path*",
    "/library",
    "/library/:path*",
    "/profile",
    "/profile/:path*",
    "/dashboard",
    "/dashboard/:path*",
    "/workspace",
    "/workspace/:path*",
    "/mockups",
    "/mockups/:path*",
    "/uterus-3d",
    "/uterus-3d/:path*",
    "/breast-3d",
    "/breast-3d/:path*",
    "/ovary-atlas",
    "/ovary-atlas/:path*",
    "/paywall",
    "/paywall/:path*",
    "/admin",
    "/admin/:path*",
    "/author",
    "/author/:path*",
    "/patients",
    "/patients/:path*",
    "/reference",
    "/reference/:path*",
    "/nosologies",
    "/nosologies/:path*",
    "/guidelines",
    "/guidelines/:path*",
    "/evidence",
    "/evidence/:path*",
    "/assistant",
    "/assistant/:path*",
    "/voice-reader",
    "/voice-reader/:path*",
    "/idea-deep-endometriosis",
    "/idea-deep-endometriosis/:path*",
    "/musa",
    "/musa/:path*",
    "/demo",
    "/demo/:path*",
    "/landing",
    "/landing/:path*",
    "/lp/:path*",
    "/privacy",
    "/pricing",
    "/robots.txt",
    "/sitemap.xml",
    "/offer",
    "/contacts",
    "/terms",
    "/cookies",
    "/unsubscribe",
    "/blog",
    "/blog/:path*",
    "/auth/:path*",
    "/clinical-atlas",
    "/clinical-atlas/:path*",
    "/clinical",
    "/clinical/:path*",
    "/education",
    "/education/:path*",
    "/books",
    "/books/:path*",
  ],
};

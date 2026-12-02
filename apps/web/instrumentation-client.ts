import * as Sentry from "@sentry/nextjs";

import { isClinicalRoutePath, isReplayBlockedPath } from "@/lib/sentry/flags";

import "./sentry.client.config";

/** Skip navigation transactions on patient, protocol, and case routes. */
export function onRouterTransitionStart(href: string, navigationType: string): void {
  if (isClinicalRoutePath(href) || isReplayBlockedPath(href)) return;
  Sentry.captureRouterTransitionStart(href, navigationType);
}

/** Same special cases the clinical sidebar used before the longest-href rule. */
export function clinicalNavHrefMatches(pathname: string, href: string): boolean {
  if (href === "/ai/workspace") {
    return pathname.startsWith("/ai/workspace") || pathname.startsWith("/workspace");
  }
  if (href === "/cases") {
    return pathname === "/cases" || pathname.startsWith("/cases/") || pathname === "/community";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * A shorter item stays inactive when a longer nav href also matches.
 * `/tools` is active on itself, and not on `/tools/pharmacy`.
 */
export function clinicalSidebarItemActive(
  pathname: string,
  href: string,
  hrefs: readonly string[],
): boolean {
  if (!clinicalNavHrefMatches(pathname, href)) return false;
  return !hrefs.some((other) => other.length > href.length && clinicalNavHrefMatches(pathname, other));
}

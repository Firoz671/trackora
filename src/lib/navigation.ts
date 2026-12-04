/**
 * Pure navigation helpers, kept separate from the client navigation component
 * so the active-route rules can be tested without a Next.js router.
 */
export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

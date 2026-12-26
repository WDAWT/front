import type { Location } from "react-router"

/** The login page, which then leads back to the page that was asked for. */
export function logInAddress({
  pathname,
  search,
  hash,
}: Pick<Location, "pathname" | "search" | "hash">): string {
  return `/login?${new URLSearchParams({ next: pathname + search + hash })}`
}

/**
 * Where to go after logging in: the page that was asked for, or the home page.
 *
 * Anyone can write a link to the login page. Only an address of the site is accepted, so that no
 * link leads from here to a copy of the site.
 */
export function addressAfterLogIn(search: URLSearchParams): string {
  const next = search.get("next")
  if (!next?.startsWith("/")) return "/"

  // Read it as a browser does: for it, `/\example.com` is another site.
  const { origin, pathname, search: query, hash } = new URL(next, location.href)
  const isOurs = origin === location.origin && !pathname.startsWith("//")
  return isOurs ? pathname + query + hash : "/"
}

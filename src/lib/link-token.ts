/**
 * What the link of an e-mail proves, or nothing when the link is not whole.
 *
 * It follows `#`, which the browser never sends to a server.
 */
export function tokenOf(hash: string): string | undefined {
  return new URLSearchParams(hash.slice(1)).get("token") || undefined
}

/** The address of a page that only shows what a token gives. */
export function linkWithToken(pathname: string, token: string): string {
  return `${pathname}#${new URLSearchParams({ token })}`
}

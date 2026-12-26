/**
 * What the link of an e-mail proves, or nothing when the link is not whole.
 *
 * It follows `#`, which the browser never sends to a server.
 */
export function tokenOf(hash: string): string | undefined {
  return new URLSearchParams(hash.slice(1)).get("token") || undefined
}

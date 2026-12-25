/**
 * The name of the shop that sells a supplement: the host of its address, without `www.`.
 *
 * Gives nothing for what is not a web page. Members choose this address, and `javascript:` would
 * run their code in the browser of the others.
 */
export function shopOf(address: string | null): string | undefined {
  if (!address || !URL.canParse(address)) return undefined
  const { protocol, hostname } = new URL(address)
  if (protocol !== "https:" && protocol !== "http:") return undefined
  return hostname.replace(/^www\./, "")
}

/** One entry of the history of this tab. */
export type Visit = {
  /** What leads to it again. */
  path: string
  /** The one of its location, which stays when the page is reloaded. */
  key?: string
  /** Opened above the entry before it: a sheet above its page, or a form above its sheet. */
  isAbove?: boolean
  /** Opened by another page: a meal of the home page, above my meals. */
  isLifted?: boolean
  /** The arrow led there without a page to come back to. Nothing comes before it. */
  isStart?: boolean
}

/** The entries that this tab went through, by their place in the history. Some are unknown. */
export type Visits = readonly (Visit | undefined)[]

export type Page =
  | "home"
  | "me"
  | "progress"
  | "healthStats"
  | "settings"
  | "feedback"
  | { userId: string }

/** The page of an address, whatever its tab. Nothing for one that nobody comes back to. */
export function pageOf(path: string): Page | undefined {
  const { pathname } = new URL(path, "http://localhost")
  const [first, second, third] = pathname.split("/").filter(Boolean)
  if (!first) return "home"
  if (first === "me") {
    if (second === "health" && third === "stats") return "healthStats"
    return second === "progress" ? "progress" : "me"
  }
  if (first === "users" && second) return { userId: second }
  if (first === "settings" || first === "feedback") return first
}

/** The page under the windows of an entry. */
export function baseOf(visits: Visits, index: number): number {
  let base = index
  while (visits[base]?.isAbove && visits[base - 1]) base--
  return base
}

/** The page under everything that is open, even when some windows opened others on another page. */
export function pageUnder(visits: Visits, index: number): number {
  let page = baseOf(visits, index)
  while (visits[page]?.isLifted) page = baseOf(visits, page - 1)
  return page
}

/**
 * The entry that the way back leads to: the page one comes from, as it was.
 *
 * Going again to a page forgets the ones that came after it, and the home page forgets them all:
 * the way back never goes round in circles.
 */
export function previousPage(
  visits: Visits,
  index: number
): number | undefined {
  let first = index
  while (visits[first - 1]) first--

  let trail: { key: string; index: number }[] = []
  for (let next = first; next <= index; next++) {
    const visit = visits[next]
    const key = keyAt(visits, next)
    if (!visit || visit.isStart || key === "home") {
      trail = []
      continue
    }
    if (next === first) continue

    const base = baseOf(visits, next - 1)
    const from = keyAt(visits, base)
    if (from === key) continue
    const seen = key ? trail.findIndex((page) => page.key === key) : -1
    if (seen >= 0) trail = trail.slice(0, seen)
    // A page that only carried a window of another one is not a page one comes from.
    else if (from && !visits[base]?.isLifted) {
      trail = [...trail, { key: from, index: base }]
    }
  }
  return trail.at(-1)?.index
}

function keyAt(visits: Visits, index: number): string | undefined {
  const page = visits[index] && pageOf(visits[index].path)
  return typeof page === "object" ? `users/${page.userId}` : page
}

import { describe, expect, it } from "vitest"

import { baseOf, pageOf, pageUnder, previousPage, type Visit } from "./visits"

const above = (path: string): Visit => ({ path, isAbove: true })
const lifted = (path: string): Visit => ({ path, isLifted: true })

/** Where the way back leads, from the last of these entries. */
function backFrom(...entries: (string | Visit)[]) {
  const visits = entries.map((entry) =>
    typeof entry === "string" ? { path: entry } : entry
  )
  const index = previousPage(visits, visits.length - 1)
  return index === undefined ? undefined : visits[index].path
}

describe("pageOf", () => {
  it.each([
    ["/", "home"],
    ["/?day=1", "home"],
    ["/me", "me"],
    ["/me/meals?meal=1", "me"],
    ["/me/health", "me"],
    ["/me/health/stats?add", "healthStats"],
    ["/me/progress/history", "progress"],
    ["/settings#health", "settings"],
    ["/feedback/bugs", "feedback"],
    ["/users/7/days", { userId: "7" }],
  ])("knows the page of %s", (path, page) => {
    expect(pageOf(path)).toEqual(page)
  })

  it.each(["/login", "/calendar#token=1", "/nowhere"])(
    "never comes back to %s",
    (path) => {
      expect(pageOf(path)).toBeUndefined()
    }
  )
})

describe("previousPage", () => {
  it("knows nothing about the first page of a visit", () => {
    expect(backFrom("/me/meals")).toBeUndefined()
  })

  it("leads to the page one comes from, on its last tab", () => {
    expect(backFrom("/", "/me", "/me/meals", "/settings")).toBe("/me/meals")
    expect(backFrom("/users/7", "/users/7/days", "/login")).toBe(
      "/users/7/days"
    )
  })

  it("does not count the tabs of the same page", () => {
    expect(backFrom("/", "/me", "/me/meals", "/me/days")).toBe("/")
  })

  it("knows that the charts of the health entries are another page", () => {
    expect(backFrom("/me/health", "/me/health/stats")).toBe("/me/health")
  })

  it("goes from one profile to another", () => {
    expect(backFrom("/", "/users/7", "/users/8")).toBe("/users/7")
  })

  it("forgets what came after a page that is seen again", () => {
    expect(backFrom("/", "/me", "/settings", "/me")).toBe("/")
    expect(backFrom("/me", "/me/progress", "/me")).toBeUndefined()
  })

  it("starts again from the home page", () => {
    expect(backFrom("/me", "/settings", "/")).toBeUndefined()
    expect(backFrom("/me", "/", "/feedback")).toBe("/")
  })

  it("leads to the page itself, not to what was open above it", () => {
    expect(
      backFrom("/", "/me/health", above("/me/health?add"), "/settings#health")
    ).toBe("/me/health")
  })

  it("does not come back to a page that only carried a window of another one", () => {
    expect(
      backFrom(
        "/",
        lifted("/me/days?day=1"),
        above("/me/days?day=1&meal=2"),
        "/feedback"
      )
    ).toBe("/")
  })

  it("does not come back to a page without a name", () => {
    expect(backFrom("/users/7", "/login", "/register")).toBe("/users/7")
    expect(backFrom("/login", "/")).toBeUndefined()
  })

  it("stops where the arrow led to the page above", () => {
    expect(
      backFrom("/settings", { path: "/me", isStart: true })
    ).toBeUndefined()
  })

  it("only reads the entries that follow each other", () => {
    const visits = [{ path: "/" }, undefined, { path: "/me" }]
    expect(previousPage(visits, 2)).toBeUndefined()
  })
})

describe("pageUnder", () => {
  const visits = [
    { path: "/me/days" },
    above("/me/days?day=1"),
    above("/me/days?day=1&meal=2"),
    lifted("/me/meals?edit=2"),
  ]

  it("goes through the windows of every page", () => {
    expect(pageUnder(visits, 3)).toBe(0)
    expect(pageUnder(visits, 2)).toBe(0)
    expect(pageUnder(visits, 0)).toBe(0)
  })

  it("is the page that opened them all", () => {
    const fromHome = [{ path: "/" }, lifted("/me/meals?meal=2"), visits[3]]
    expect(pageUnder(fromHome, 2)).toBe(0)
  })

  it("counts the page that is not known any more", () => {
    expect(pageUnder([undefined, ...visits.slice(3)], 1)).toBe(0)
  })
})

describe("baseOf", () => {
  it("is the page under every window", () => {
    const visits = [
      { path: "/" },
      { path: "/me/meals" },
      above("/me/meals?meal=1"),
      above("/me/meals?edit=1"),
    ]
    expect(baseOf(visits, 3)).toBe(1)
    expect(baseOf(visits, 1)).toBe(1)
  })
})

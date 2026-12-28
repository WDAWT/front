import { expect, test, type Page } from "@playwright/test"

import type { components } from "../src/api/schema.d.ts"

import { API, dayInParis, logOut, menu, signUp, spoil } from "./helpers.ts"
import { button, comeBack } from "./my-page.ts"

test.use({ locale: "fr-FR", timezoneId: "Europe/Paris" })

type Calendar = components["schemas"]["SharedCalendarResponse"]

// The whole way, from the e-mail to the calendar, is in restock-emails.spec.ts.
const PAGE = "/calendar#token=aZ09_-x"
const EVENT = { day: "2027-01-11", supplements: ["Oméga-3", "Zinc"] }
const NOT_ADDED: Calendar = {
  status: "not_added",
  read_at: null,
  file_day: null,
  event: EVENT,
  language: "fr",
}
const OFFLINE = "Impossible de joindre le serveur. Vérifie ta connexion."

const title = (page: Page) => page.getByRole("heading", { level: 1 })
const pick = (page: Page, name: RegExp) =>
  page.getByRole("listitem").getByRole("link", { name })
const apple = (page: Page) => pick(page, /^Apple Calendrier/)
const outlook = (page: Page) => pick(page, /^Outlook Compte personnel/)
const outlookWork = (page: Page) => pick(page, /^Outlook, travail ou école/)
const help = (page: Page) => button(page, "Ça ne marche pas ?")

type Answer = Partial<Calendar> | "gone" | "offline"

/** Opens the page. What is given back changes what the API answers from then on. */
async function openCalendar(page: Page, first: Answer = {}) {
  let answer = first
  let calls = 0
  await page.route(`${API}/calendars/aZ09_-x`, (route) => {
    calls++
    if (answer === "offline") return route.abort()
    return answer === "gone"
      ? route.fulfill({ status: 404, json: { code: "not_found" } })
      : route.fulfill({ json: { ...NOT_ADDED, ...answer } })
  })
  await page.goto(PAGE)
  await expect(title(page).or(page.getByRole("alert"))).toBeVisible()
  return {
    become: (next: Answer) => void (answer = next),
    countCalls: () => calls,
  }
}

/** Outlook has nothing to do in these tests. Gives the addresses it receives. */
async function standForOutlook(page: Page) {
  const visits: URL[] = []
  await page.context().route(/^https:\/\/outlook\./, (route) => {
    visits.push(new URL(route.request().url()))
    return route.fulfill({ contentType: "text/html", body: "Outlook" })
  })
  return visits
}

test("the page says what the calendar will show", async ({ page }) => {
  await openCalendar(page)
  await expect(title(page)).toHaveText("Ajouter à mon calendrier")
  const event = page.getByRole("main").locator("section").first()
  await expect(event.getByRole("heading")).toHaveText(
    "Réapprovisionnement des compléments alimentaires"
  )
  await expect(event).toContainText("Oméga-3, Zinc")
  await expect(event.getByRole("time")).toHaveAttribute(
    "datetime",
    "2027-01-11"
  )
  await expect(event.getByRole("time")).toMatchAriaSnapshot(
    "- time: 11 janvier 2027"
  )
  await expect(
    page.getByRole("link", { name: "Accueil", exact: true })
  ).toHaveAttribute("href", "/")

  await button(page, "Changer de langue").click()
  await expect(title(page)).toHaveText("Add to my calendar")
  await page.getByRole("button", { name: "Switch to dark mode" }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)
})

test("Apple Calendar subscribes to the address, and the page sees it", async ({
  page,
}) => {
  const { become } = await openCalendar(page)
  const { apiUrl } = await page.evaluate(
    () => (window as unknown as { wdawt: { apiUrl: string } }).wdawt
  )
  const address = `${apiUrl.replace(/^https?/, "webcal")}/calendars/aZ09_-x.ics`
  await expect(apple(page)).toHaveAttribute("href", address)
  await expect(apple(page)).not.toHaveAttribute("target")

  await apple(page).click()
  const finish = page.getByRole("heading", {
    name: "Termine dans Apple Calendrier",
  })
  await expect(finish).toBeFocused()
  await expect(
    page.getByRole("link", { name: "Ouvrir Apple Calendrier" })
  ).toHaveAttribute("href", address)
  await expect(title(page)).toHaveText("Ajouter à mon calendrier")

  become({ status: "connected", read_at: new Date().toISOString() })
  // Without coming back to the page: it asks by itself.
  await expect(title(page)).toHaveText("Mon calendrier", { timeout: 10_000 })
  const note = page.getByText("Ton calendrier est relié.")
  await expect(note.locator("xpath=ancestor::p")).toBeFocused()
  await expect(note.locator("xpath=ancestor::p")).toContainText(
    /Il a lu ta liste aujourd'hui à \d\d:\d\d, et il se met à jour tout seul\./
  )
  await expect(finish).toBeHidden()
  await expect(page.getByText("L'ajouter à un autre calendrier")).toBeVisible()

  // The page cannot know when a second one has read it: it stays there.
  await apple(page).click()
  await expect(finish).toBeFocused()
  await comeBack(page)
  await expect(finish).toBeVisible()
})

test("Outlook opens in another tab with the address and a name", async ({
  page,
}) => {
  const visits = await standForOutlook(page)
  await openCalendar(page)

  for (const [link, host] of [
    [outlook(page), "outlook.live.com"],
    [outlookWork(page), "outlook.office.com"],
  ] as const) {
    const [tab] = await Promise.all([page.waitForEvent("popup"), link.click()])
    await expect(tab.locator("body")).toHaveText("Outlook")
    expect(await tab.evaluate(() => window.opener)).toBeNull()
    await tab.close()
    const { hostname, pathname, searchParams } = visits.at(-1)!
    expect(hostname).toBe(host)
    expect(pathname).toBe("/calendar/0/addfromweb")
    expect(searchParams.get("url")).toMatch(
      /^https?:\/\/.+\/calendars\/aZ09_-x\.ics$/
    )
    expect(searchParams.get("name")).toMatch(
      /^WDAWT\s: compléments à racheter$/
    )

    await expect(
      page.getByRole("heading", { name: "Termine dans Outlook" })
    ).toBeFocused()
    await button(page, "Choisir un autre calendrier").click()
    // The one that was picked, not the first one.
    await expect(link).toBeFocused()
  }
})

test("the second click of a double click opens nothing more", async ({
  page,
}) => {
  const visits = await standForOutlook(page)
  await openCalendar(page)
  await outlookWork(page).dblclick()
  await expect(
    page.getByRole("heading", { name: "Termine dans Outlook" })
  ).toBeVisible()
  await expect.poll(() => visits.length).toBe(1)

  await button(page, "Choisir un autre calendrier").dblclick()
  await expect(outlookWork(page)).toBeFocused()
  expect(visits).toHaveLength(1)
})

test("the page only asks again and again while it waits", async ({ page }) => {
  await page.clock.install()
  const { become, countCalls } = await openCalendar(page)
  await page.clock.runFor(30_000)
  const before = countCalls()
  expect(before).toBe(1)

  await apple(page).click()
  await page.clock.runFor(5_100)
  await expect.poll(countCalls).toBe(before + 1)
  await button(page, "Choisir un autre calendrier").click()
  await page.clock.runFor(30_000)
  expect(countCalls()).toBe(before + 1)

  // The member changes the address meanwhile.
  await apple(page).click()
  become("gone")
  await page.clock.runFor(5_100)
  await expect(title(page)).toHaveText("Ce lien ne marche plus")
  const last = countCalls()
  await page.clock.runFor(30_000)
  expect(countCalls()).toBe(last)
})

test("the address can be copied, and the event downloaded alone", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await openCalendar(page)
  await expect(help(page)).toHaveAttribute("aria-expanded", "false")
  await help(page).press("Enter")
  await expect(help(page)).toHaveAttribute("aria-expanded", "true")

  const address = page.getByLabel("Copier l'adresse du calendrier")
  await expect(address).toHaveValue(/^https?:\/\/.+\/calendars\/aZ09_-x\.ics$/)
  await expect(address).not.toBeEditable()
  await button(page, "Copier").click()
  await expect(button(page, "Copiée")).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    await address.inputValue()
  )
  await expect(button(page, "Copier")).toBeVisible()

  await expect(page.getByRole("link", { name: "Télécharger" })).toHaveAttribute(
    "href",
    (await address.inputValue()).replace(/\.ics$/, "/event.ics")
  )
  await help(page).click()
  await expect(address).toBeHidden()
})

test("a file that is not up to date any more must be deleted by hand", async ({
  page,
}) => {
  const outdated = { status: "file_outdated", file_day: "2027-01-05" } as const
  const { become } = await openCalendar(page, outdated)
  await expect(title(page)).toHaveText("Mettre mon calendrier à jour")
  await expect(page.getByRole("main")).toContainText(
    /indique encore le mardi\s5\sjanvier(\s2027)?\. Supprime cet ancien événement/
  )

  // Without anything to buy, an event of the past bothers nobody.
  become({ ...outdated, file_day: "2026-01-05", event: null })
  await comeBack(page)
  await expect(title(page)).toHaveText("Ajouter à mon calendrier")
  await expect(page.getByRole("main")).not.toContainText("indique encore")
})

test("without a reminder, the calendar can already be connected", async ({
  page,
}) => {
  const { become } = await openCalendar(page, { event: null })
  const main = page.getByRole("main")
  await expect(main).toContainText("Pas de rappel pour l'instant")
  await expect(main).toContainText(
    "Tu peux déjà relier ton calendrier : le rappel y apparaîtra tout seul."
  )
  await expect(apple(page)).toBeVisible()
  await help(page).click()
  await expect(button(page, "Copier")).toBeVisible()
  await expect(page.getByRole("link", { name: "Télécharger" })).toHaveCount(0)

  const yesterday = `${dayInParis(1)}T12:00:00Z`
  become({ status: "connected", read_at: yesterday, event: null })
  await comeBack(page)
  await expect(title(page)).toHaveText("Mon calendrier")
  await expect(main).toContainText(/Il a lu ta liste hier à \d\d:\d\d/)
  await expect(main).toContainText(
    "Le prochain rappel apparaîtra tout seul dans ton calendrier."
  )
})

test("an address that does not work any more leads to the settings", async ({
  page,
}) => {
  // The real API does not know this one.
  await page.goto("/calendar#token=unknown")
  await expect(title(page)).toHaveText("Ce lien ne marche plus")
  await page.goto("/calendar")
  await expect(title(page)).toHaveText("Ce lien ne marche plus")

  await page.getByRole("link", { name: "Ouvrir mes réglages" }).click()
  await expect(page).toHaveURL("/login?next=%2Fsettings%23reminders")
  await page.getByRole("link", { name: "Créer un compte" }).click()
  await signUp(page)
  await expect(page).toHaveURL("/settings#reminders")
  await expect(
    page.getByRole("heading", { name: "Rappels de stock" })
  ).toBeInViewport()
})

test("when the API does not answer, the page offers to try again", async ({
  page,
}) => {
  const { become, countCalls } = await openCalendar(page, "offline")
  await expect(page.getByRole("alert")).toContainText(OFFLINE)
  become({})
  await button(page, "Réessayer").click()
  await expect(title(page)).toHaveText("Ajouter à mon calendrier")

  // What is there stays when the next answer does not come.
  become("offline")
  const before = countCalls()
  await comeBack(page)
  // It tries twice.
  await expect.poll(countCalls).toBe(before + 2)
  await expect(apple(page)).toBeVisible()
  await expect(page.getByRole("alert")).toHaveCount(0)
})

test("the page stays when the session ends in another tab", async ({
  context,
  page,
}) => {
  await page.goto("/register")
  await signUp(page)
  const { become } = await openCalendar(page)
  const otherTab = await context.newPage()
  await otherTab.goto("/")
  await expect(menu(otherTab)).toBeVisible()
  await logOut(otherTab)

  await expect(title(page)).toHaveText("Ajouter à mon calendrier")
  become({ event: null })
  await comeBack(page)
  await expect(page.getByRole("main")).toContainText(
    "Pas de rappel pour l'instant"
  )
  await page.getByRole("link", { name: "Accueil", exact: true }).click()
  await expect(page).toHaveURL("/")
})

test("a session that expires there does not ask to log in", async ({
  page,
}) => {
  await page.goto("/register")
  await signUp(page)
  await openCalendar(page)
  await spoil(page, "access_token", "refresh_token")
  const refused = page.waitForResponse(
    (response) => response.url().includes("/auth/") && response.status() === 401
  )
  // The page needs no session, but the language goes to the API.
  await button(page, "Changer de langue").click()
  await refused
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem("wdawt-session")))
    .toBeNull()
  await expect(title(page)).toHaveText("Add to my calendar")
  await page.getByRole("link", { name: "Home" }).click()
  await expect(page).toHaveURL("/")
  await expect(page.getByRole("link", { name: "Log in" })).toBeVisible()
})

test.describe("on the smallest phones", () => {
  test.use({ viewport: { width: 320, height: 640 } })

  test("nothing sticks out, in both languages", async ({ page }) => {
    await openCalendar(page, {
      status: "file_outdated",
      file_day: "2027-01-05",
      event: { ...EVENT, supplements: ["Zinc", "N".repeat(80)] },
    })
    const width = () =>
      page.evaluate(() => document.documentElement.scrollWidth)
    await help(page).click()
    expect(await width()).toBe(320)
    await apple(page).click()
    expect(await width()).toBe(320)
    await button(page, "Changer de langue").click()
    await expect(
      page.getByRole("heading", { name: "Finish in Apple Calendar" })
    ).toBeVisible()
    expect(await width()).toBe(320)
  })
})

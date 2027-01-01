import { expect, test, type Page } from "@playwright/test"

import type { components } from "../src/api/schema.d.ts"

import {
  API,
  callApi,
  dayInParis,
  holdAnswer,
  inFrench,
  logIn,
  logOut,
  otherYear,
  PASSWORD,
  signUp,
  visitAsAdmin,
} from "./helpers.ts"
import {
  button,
  card,
  comeBack,
  link,
  question,
  tab,
  toast,
} from "./my-page.ts"

type Entry = components["schemas"]["HealthEntryResponse"]
type Periods = components["schemas"]["HealthPeriodsResponse"]

test.use({ locale: "fr-FR" })

const NETWORK_ERROR = "Impossible de joindre le serveur. Vérifie ta connexion."
const FIRST = "Remplir ma première fiche"
const TODAY = "Remplir la fiche d'aujourd'hui"

/** « mercredi 23 décembre », as the site writes it. */
const dayName = (daysAgo = 0, today = dayInParis()) => {
  const day = dayInParis(daysAgo)
  return inFrench(day, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: otherYear(day, today),
  })
}
/** Midnight in Paris, in winter or in summer. */
const startOfToday = () =>
  [1, 2]
    .map((hours) => Date.parse(`${dayInParis()}T00:00:00+0${hours}:00`))
    .find((moment) =>
      new Date(moment)
        .toLocaleTimeString("fr-FR", { timeZone: "Europe/Paris" })
        .startsWith("00:00")
    )!
/** Whatever its capital: it starts a title, or is inside a question. */
const named = (name: string) => new RegExp(name.replace(/\s/g, "\\s"), "i")

const sheet = (page: Page, name = dayName()) =>
  page.getByRole("dialog", { name: named(name) })
const form = (page: Page) =>
  page.getByRole("dialog", { name: /^(Remplir|Modifier) ma fiche Santé$/ })
const score = (page: Page, name: string, value: number) =>
  page
    .getByRole("radiogroup", { name })
    .getByRole("radio", { name: `${value}`, exact: true })
const day = (page: Page, daysAgo: number, state: string, today?: string) =>
  page
    .getByRole("group", { name: "Quel jour ?" })
    .getByRole("button", {
      name: named(`${dayName(daysAgo, today)}, ${state}`),
    })
/** What the sheet says about something. */
const fact = (page: Page, name: string) =>
  sheet(page)
    .getByRole("term")
    .filter({ hasText: new RegExp(`^${name}$`) })
    .locator("xpath=following-sibling::dd[1]")

const fillIn = (page: Page, daysAgo: number, answers: Partial<Entry> = {}) =>
  callApi<Entry>(page, "POST", "/health-entries", {
    period: "day",
    starts_on: dayInParis(daysAgo),
    fatigue_level: 4,
    ...answers,
  })

/** A new member on the page of their entries. */
async function openMyHealth(page: Page, ...entries: Partial<Entry>[]) {
  await page.goto("/register")
  const member = await signUp(page)
  const added: Entry[] = []
  for (const [daysAgo, answers] of entries.entries()) {
    added.push(await fillIn(page, daysAgo, answers))
  }
  await page.goto("/me/health")
  await expect(page.getByText("Une fiche par jour")).toBeVisible()
  return { ...member, entries: added }
}

test("a member fills in an entry, reads it, changes it, then deletes it", async ({
  page,
}) => {
  await page.goto("/register")
  await signUp(page)
  await page.goto("/me")
  await expect(tab(page, "Santé")).toHaveAccessibleName("Santé")
  await tab(page, "Santé").click()
  await expect(page).toHaveURL("/me/health")

  await test.step("at least one answer is needed", async () => {
    await card(page, FIRST).click()
    await expect(page).toHaveURL("/me/health?add")
    await expect(form(page)).toContainText(named(dayName()))
    await expect(day(page, 0, "pas remplie")).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    await expect(page.getByLabel("Où ?")).toHaveCount(0)
    await button(page, "Enregistrer").click()
    await expect(form(page).getByRole("alert")).toHaveText(
      "Réponds à au moins une question."
    )
    // An answer that is taken back does not count.
    await score(page, "Douleur", 0).click()
    await expect(form(page).getByRole("alert")).toHaveCount(0)
    await score(page, "Douleur", 0).click()
    await expect(score(page, "Douleur", 0)).not.toBeChecked()
    await expect(form(page).getByRole("alert")).toBeVisible()
  })

  await test.step("the weight makes sense", async () => {
    const weight = page.getByLabel("Poids")
    for (const wrong of ["0", "500,5", "soixante"]) {
      await weight.fill(wrong)
      await button(page, "Enregistrer").click()
      await expect(weight).toHaveAccessibleDescription(
        /Vérifie le poids : plus de 0 et au plus 500 kg/
      )
      await expect(weight).toBeFocused()
      await expect(form(page).getByRole("alert")).toHaveCount(0)
    }
    await weight.fill("64,25")
    await expect(weight).toHaveAccessibleDescription("kg")
  })

  await test.step("the time slept makes sense", async () => {
    const error = page.getByText(
      "Il faut une durée de 24 h au plus, avec 59 minutes au plus."
    )
    await page.getByLabel("Heures").fill("7h")
    await expect(page.getByLabel("Heures")).toHaveValue("7")
    await page.getByLabel("Minutes").fill("75")
    await button(page, "Enregistrer").click()
    await expect(error).toBeVisible()
    await expect(page.getByLabel("Heures")).toBeFocused()
    await page.getByLabel("Minutes").fill("5")
    await expect(error).toHaveCount(0)
  })

  await test.step("fills in the rest, and saves", async () => {
    await score(page, "Qualité du sommeil", 7).click()
    await score(page, "Stress, anxiété", 0).click()
    await page.getByRole("radio", { name: "Oui" }).click()
    await button(page, "Jambes").click()
    await button(page, "Dos").click()
    await expect(page.getByLabel("Où ?")).toHaveValue("Jambes, dos")
    await page.getByLabel("Où ?").fill("Mollet gauche, dos")
    await expect(button(page, "Dos")).toHaveAttribute("aria-pressed", "true")
    await expect(button(page, "Jambes")).toHaveAttribute(
      "aria-pressed",
      "false"
    )
    await button(page, "Dos").click()
    await expect(page.getByLabel("Où ?")).toHaveValue("Mollet gauche")
    await page.getByLabel("Autres remarques").fill("Ligne une.\nLigne deux.")
    await button(page, "Enregistrer").click()
    await expect(toast(page, "Fiche enregistrée")).toBeVisible()
    await expect(page).toHaveURL("/me/health")
    await expect(tab(page, "Santé")).toHaveAccessibleName(/^Santé\s1$/)
    await expect(card(page, "Rattraper un jour")).toBeVisible()
    await expect(card(page, "de sommeil")).toContainText(
      /7\sh\s05 de sommeil, 64,25\skg/
    )
  })

  await test.step("reads it from the toast", async () => {
    await button(page, "Voir").click()
    await expect(sheet(page)).toContainText("Fiche quotidienne")
    await expect(sheet(page)).toContainText(/7\sh\s05\s*de sommeil/)
    await expect(fact(page, "Poids")).toHaveText(/^64,25\skg$/)
    await expect(fact(page, "Qualité")).toContainText("7 sur 10")
    await expect(fact(page, "Stress, anxiété")).toContainText("0 sur 10")
    await expect(fact(page, "Douleur")).toHaveText("Pas de réponse")
    await expect(fact(page, "Courbatures")).toHaveText("Mollet gauche")
    await expect(fact(page, "Remarques")).toHaveText("Ligne une.\nLigne deux.")
  })

  await test.step("changes it", async () => {
    await link(page, "Modifier").click()
    await expect(page).toHaveURL(/\/me\/health\?edit=/)
    await expect(page.getByLabel("Minutes")).toHaveValue("05")
    await page.getByLabel("Heures").fill("")
    await page.getByLabel("Minutes").fill("")
    await expect(page.getByLabel("Poids")).toHaveValue("64,25")
    await page.getByLabel("Poids").fill("")
    // Without soreness, there is no area either.
    await page.getByRole("radio", { name: "Non" }).click()
    await expect(page.getByLabel("Où ?")).toHaveCount(0)
    await score(page, "Stress, anxiété", 0).click()
    await button(page, "Enregistrer").click()
    await expect(toast(page, "Modifications enregistrées")).toBeVisible()
    await expect(page).toHaveURL("/me/health")
    await card(page, "Durée du sommeil non notée").click()
    await expect(fact(page, "Qualité")).toContainText("7 sur 10")
    await expect(fact(page, "Poids")).toHaveCount(0)
    await expect(fact(page, "Stress, anxiété")).toHaveText("Pas de réponse")
    await expect(fact(page, "Courbatures")).toHaveText("Aucune")
    await expect(fact(page, "Remarques")).toHaveText("Ligne une.\nLigne deux.")
  })

  await test.step("deletes it", async () => {
    await button(page, "Supprimer").click()
    await expect(question(page)).toContainText(
      named(`Supprimer la fiche du ${dayName()} \\?`)
    )
    await button(page, "Annuler").click()
    await expect(sheet(page)).toBeVisible()
    await button(page, "Supprimer").click()
    await question(page).getByRole("button", { name: "Supprimer" }).click()
    await expect(toast(page, "Fiche supprimée")).toBeVisible()
    await expect(page).toHaveURL("/me/health")
    await expect(card(page, FIRST)).toBeFocused()
    await expect(tab(page, "Santé")).toHaveAccessibleName("Santé")
  })
})

test("the last seven days can be filled in, and changed", async ({ page }) => {
  await openMyHealth(page, { notes: "Aujourd'hui" }, { notes: "Hier" })
  await card(page, "Rattraper un jour").click()

  await test.step("starts with the last one that is missing", async () => {
    await expect(day(page, 2, "pas remplie")).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    await expect(
      page.getByRole("group", { name: "Quel jour ?" }).getByRole("button")
    ).toHaveCount(7)
    await expect(form(page)).toContainText("La nuit d'avant")
  })

  await test.step("keeps what was typed for another missing day", async () => {
    await score(page, "Fatigue", 9).click()
    await day(page, 6, "pas remplie").click()
    await expect(form(page)).toContainText(named(dayName(6)))
    await expect(score(page, "Fatigue", 9)).toBeChecked()
  })

  await test.step("asks before it shows another entry", async () => {
    await day(page, 1, "déjà remplie").click()
    await expect(question(page)).toContainText("Quitter sans enregistrer ?")
    // The Back button asks the same thing, once.
    await page.goBack()
    await expect(question(page)).toHaveCount(1)
    await button(page, "Rester").click()
    await expect(question(page)).toHaveCount(1)
    await button(page, "Rester").click()
    await expect(score(page, "Fatigue", 9)).toBeChecked()
    await day(page, 1, "déjà remplie").click()
    await button(page, "Quitter").click()
    await expect(page.getByLabel("Autres remarques")).toHaveValue("Hier")
    await expect(score(page, "Fatigue", 4)).toBeChecked()
    await expect(
      page.getByRole("dialog", { name: "Modifier ma fiche Santé" })
    ).toBeVisible()
    // Nothing was typed: nothing to ask.
    await day(page, 0, "déjà remplie").click()
    await expect(page.getByLabel("Autres remarques")).toHaveValue("Aujourd'hui")
    await expect(form(page)).toContainText("La nuit dernière")
  })

  await test.step("saves the one that is shown", async () => {
    await page.getByLabel("Autres remarques").fill("Ce soir")
    await button(page, "Enregistrer").click()
    await expect(toast(page, "Modifications enregistrées")).toBeVisible()
    await expect(card(page, "Ce soir")).toBeVisible()
    await expect(card(page, "Hier")).toBeVisible()
  })
})

test("when every day is filled in, nothing is left to add", async ({
  page,
}) => {
  await openMyHealth(page, ...Array.from({ length: 7 }, () => ({})))
  await expect(
    page.getByRole("main").getByRole("link", { name: named(dayName(6)) })
  ).toBeVisible()
  await expect(page.getByRole("main").getByText("Rattraper")).toHaveCount(0)
  // The menus still lead here: they open the entry of today.
  await page.goto("/me/health?add")
  await expect(
    page.getByRole("dialog", { name: "Modifier ma fiche Santé" })
  ).toBeVisible()
  await expect(form(page)).toContainText(named(dayName()))
})

test("an entry a week, beside the old ones", async ({ page }) => {
  await openMyHealth(page, { notes: "Un jour" })
  await page.getByRole("link", { name: "Réglages", exact: true }).click()
  await expect(page).toHaveURL("/settings#health")
  await expect(page.getByRole("heading", { name: "Santé" })).toBeInViewport()
  await page.getByRole("radio", { name: "Hebdomadaire" }).click()
  await toast(page, "Modifications enregistrées").waitFor()

  await page.goBack()
  await expect(page.getByText("Une fiche par semaine")).toBeVisible()
  await card(page, "Remplir la fiche de cette semaine").click()
  const weeks = page.getByRole("group", { name: "Quelle semaine ?" })
  await expect(weeks.getByRole("button")).toHaveCount(2)
  await expect(form(page)).toContainText("En moyenne, par nuit")
  await page.getByLabel("Heures").fill("8")
  await weeks.getByText("Semaine passée").click()
  await button(page, "Enregistrer").click()
  await toast(page, "Fiche enregistrée").waitFor()

  const { items } = await callApi<Periods>(
    page,
    "GET",
    "/users/me/health-periods"
  )
  expect(items.map(({ entry }) => entry?.sleep_minutes)).toEqual([
    undefined,
    480,
  ])
  await expect(card(page, "de sommeil par nuit")).toContainText(/Semaine du/)
  await expect(tab(page, "Santé")).toHaveAccessibleName(/^Santé\s2$/)

  // The one of the other frequency still changes, without any choice.
  await card(page, "Un jour").click()
  await link(page, "Modifier").click()
  await expect(page.getByLabel("Autres remarques")).toHaveValue("Un jour")
  await expect(weeks).toHaveCount(0)
  await expect(page.getByRole("group", { name: "Quel jour ?" })).toHaveCount(0)
  await page.getByLabel("Autres remarques").fill("Le même jour")
  await button(page, "Enregistrer").click()
  await expect(card(page, "Le même jour")).toBeVisible()
})

test("what the API refuses is said in the form", async ({ page }) => {
  await openMyHealth(page)
  await card(page, FIRST).click()
  await score(page, "Fatigue", 8).click()

  await page.route(`${API}/health-entries`, (route) => route.abort(), {
    times: 1,
  })
  await button(page, "Enregistrer").click()
  await expect(toast(page, NETWORK_ERROR)).toBeVisible()
  await expect(score(page, "Fatigue", 8)).toBeChecked()

  // Filled in from another device in the meantime.
  await fillIn(page, 0, { notes: "Depuis le téléphone" })
  // With the keyboard: the message is above the button.
  await button(page, "Enregistrer").press("Enter")
  await expect(form(page).getByRole("alert")).toHaveText(
    "Cette fiche est déjà remplie. Ferme ce formulaire pour la retrouver."
  )
  await expect(day(page, 0, "déjà remplie")).toBeVisible()
  await expect(score(page, "Fatigue", 8)).toBeChecked()

  // Midnight passed while the form was open.
  await day(page, 6, "pas remplie").click()
  await expect(form(page).getByRole("alert")).toHaveCount(0)
  await page.route(
    `${API}/health-entries`,
    (route) =>
      route.fulfill({ status: 422, json: { code: "health_period_closed" } }),
    { times: 1 }
  )
  await button(page, "Enregistrer").click()
  await expect(form(page).getByRole("alert")).toBeVisible()
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Fiche enregistrée")).toBeVisible()
  await expect(card(page, "Depuis le téléphone")).toBeVisible()
})

test("what is typed while it is being saved is not lost", async ({ page }) => {
  await openMyHealth(page)
  await card(page, FIRST).click()
  await score(page, "Fatigue", 8).click()
  const letGo = await holdAnswer(page, "POST", /\/health-entries$/)
  await button(page, "Enregistrer").click()
  // Nothing changes any more: what the page would close with it was saved.
  await expect(page.getByLabel("Autres remarques")).not.toBeEditable()
  await expect(page.getByLabel("Heures")).not.toBeEditable()
  await expect(day(page, 3, "pas remplie")).toBeDisabled()
  await score(page, "Fatigue", 8).click()
  await score(page, "Douleur", 2).click()
  await expect(score(page, "Fatigue", 8)).toBeChecked()
  await expect(score(page, "Douleur", 2)).not.toBeChecked()
  letGo()
  await expect(toast(page, "Fiche enregistrée")).toBeVisible()
  await expect(form(page)).toHaveCount(0)
})

test("an entry deleted from another device can be filled in again", async ({
  page,
}) => {
  const { entries } = await openMyHealth(page, { notes: "Bien dormi" })
  await card(page, "Bien dormi").click()
  await link(page, "Modifier").click()
  await page.getByLabel("Autres remarques").fill("Très bien dormi")
  await callApi(page, "DELETE", `/health-entries/${entries[0].id}`)
  await button(page, "Enregistrer").click()
  await expect(
    page.getByRole("dialog", { name: "Remplir ma fiche Santé" })
  ).toBeVisible()
  await expect(day(page, 0, "pas remplie")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await button(page, "Enregistrer").press("Enter")
  await expect(toast(page, "Fiche enregistrée")).toBeVisible()
  await expect(card(page, "Très bien dormi")).toBeVisible()
})

test("the form starts with the days as they are now", async ({ page }) => {
  await openMyHealth(page)
  // The home page asks for the days again: what comes next must not be in its answer.
  const answer = page.waitForResponse(/\/health-periods$/)
  await page.getByRole("link", { name: "Accueil", exact: true }).click()
  await answer
  const first = page.getByRole("main").getByRole("link", { name: FIRST })
  await expect(first).toBeVisible()
  // From another device, while the home page was open.
  await fillIn(page, 0)
  await first.click()
  await expect(day(page, 0, "déjà remplie")).toBeVisible()
  await expect(day(page, 1, "pas remplie")).toHaveAttribute(
    "aria-pressed",
    "true"
  )

  // Once something is typed, the day does not change by itself.
  await score(page, "Fatigue", 8).click()
  await fillIn(page, 1)
  await comeBack(page)
  await expect(day(page, 1, "déjà remplie")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(score(page, "Fatigue", 8)).toBeChecked()
})

test("a page that stays open after midnight offers the new day", async ({
  page,
}) => {
  await page.goto("/register")
  await signUp(page)
  // Half a minute before today. The API only knows today: it says here what it said then.
  await page.clock.install({ time: startOfToday() - 30_000 })
  const yesterday: Periods = {
    period: "day",
    items: Array.from({ length: 7 }, (_, index) => ({
      starts_on: dayInParis(index + 1),
      entry: null,
    })),
  }
  const PERIODS = `${API}/users/me/health-periods`
  await page.route(PERIODS, (route) => route.fulfill({ json: yesterday }))
  await page.goto("/me/health?add")
  const before = dayInParis(1)
  await expect(day(page, 1, "pas remplie", before)).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(day(page, 0, "pas remplie", before)).toHaveCount(0)

  await page.unroute(PERIODS)
  await page.clock.runFor("01:00")
  await expect(day(page, 0, "pas remplie")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(form(page)).toContainText("La nuit dernière")
  await score(page, "Fatigue", 3).click()
  await button(page, "Enregistrer").click()
  await expect
    .poll(async () => {
      const { items } = await callApi<Periods>(
        page,
        "GET",
        "/users/me/health-periods"
      )
      return items[0].entry?.fatigue_level
    })
    .toBe(3)
})

test("leaving a form that was changed asks first", async ({ page }) => {
  await openMyHealth(page)
  await card(page, FIRST).click()
  await score(page, "Fatigue", 8).click()
  await page.getByRole("link", { name: "Changer", exact: true }).click()
  await expect(question(page)).toContainText("Quitter sans enregistrer ?")
  await button(page, "Rester").click()
  await expect(score(page, "Fatigue", 8)).toBeChecked()
  await page.getByRole("link", { name: "Changer", exact: true }).click()
  await button(page, "Quitter").click()
  await expect(page).toHaveURL("/settings#health")
  await expect(
    page.getByRole("switch", { name: "Partager mes fiches Santé" })
  ).toBeInViewport()
})

test("a score is chosen, and taken back, with the keyboard", async ({
  page,
}) => {
  await openMyHealth(page)
  await card(page, FIRST).click()
  await score(page, "Fatigue", 0).focus()
  await page.keyboard.press("Space")
  await expect(score(page, "Fatigue", 0)).toBeChecked()
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("ArrowRight")
  await expect(score(page, "Fatigue", 2)).toBeChecked()
  await expect(score(page, "Fatigue", 2)).toBeFocused()
  await page.keyboard.press("Space")
  await expect(score(page, "Fatigue", 2)).not.toBeChecked()

  await page.getByRole("radio", { name: "Non" }).focus()
  await page.keyboard.press("Space")
  await expect(page.getByRole("radio", { name: "Non" })).toBeChecked()
  await page.keyboard.press("Space")
  await expect(page.getByRole("radio", { name: "Non" })).not.toBeChecked()
})

test("the entries of a member are read by members only, as long as they are shared", async ({
  page,
  browser,
}) => {
  const owner = await openMyHealth(page, { notes: "Bien dormi" })
  const [entry] = owner.entries
  const address = `/users/${entry.owner_id}/health`

  const other = await browser.newContext({ locale: "fr-FR" })
  const reader = await other.newPage()

  await test.step("a visitor is asked to log in", async () => {
    const calls: string[] = []
    reader.on("request", (request) => calls.push(request.url()))
    await reader.goto(address)
    await expect(
      reader.getByRole("heading", {
        name: "Fiches Santé réservées aux membres",
      })
    ).toBeVisible()
    await expect(reader.getByText("Bien dormi")).toHaveCount(0)
    await expect(tab(reader, "Santé")).toHaveAccessibleName("Santé")
    expect(calls.filter((url) => url.includes("health-entries"))).toEqual([])
    await reader
      .getByRole("main")
      .getByRole("link", { name: "Se connecter" })
      .click()
    await expect(reader).toHaveURL(/\/login\?next=/)
  })

  await test.step("a member reads them, and changes nothing", async () => {
    await reader.goto(`/register?next=${encodeURIComponent(address)}`)
    await signUp(reader)
    await expect(reader).toHaveURL(address)
    await expect(tab(reader, "Santé")).toHaveAccessibleName(/^Santé\s1$/)
    await card(reader, "Bien dormi").click()
    await expect(sheet(reader)).toContainText("4 sur 10")
    await expect(button(reader, "Supprimer")).toHaveCount(0)
    await expect(link(reader, "Modifier")).toHaveCount(0)
    await button(reader, "Fermer").click()
    await expect(card(reader, "Bien dormi")).toBeFocused()
  })

  await test.step("then the owner keeps them private", async () => {
    await reader.getByRole("link", { name: "Accueil", exact: true }).click()
    await expect(reader).toHaveURL("/")
    await callApi(page, "PATCH", "/users/me", { health_shared: false })
    // What was read before does not show again, even while the API answers.
    const letGo = await holdAnswer(reader, "GET", /\/health-entries\?/)
    await reader.goBack()
    await expect(tab(reader, "Santé")).toHaveAccessibleName("Santé")
    await expect(reader.getByText("Bien dormi")).toHaveCount(0)
    letGo()
    await expect(
      reader.getByRole("heading", {
        name: `${owner.name} garde ses fiches Santé privées`,
      })
    ).toBeVisible()
    await expect(reader.getByText("Bien dormi")).toHaveCount(0)
    await expect(tab(reader, "Santé")).toHaveAccessibleName("Santé")
    await reader.goto(`${address}?entry=${entry.id}`)
    await expect(
      reader.getByText("Personne d'autre ne peut les lire.")
    ).toBeVisible()
    await expect(reader.getByRole("dialog")).toHaveCount(0)
    // The owner still has them.
    await page.reload()
    await expect(
      page.getByText(
        "Une fiche par jour, visible par toi, et personne d'autre."
      )
    ).toBeVisible()
    await expect(card(page, "Bien dormi")).toBeVisible()
  })
  await other.close()
})

test("an admin has no right on the entries of someone else", async ({
  page,
}) => {
  const { entries } = await openMyHealth(page, { notes: "Rien que pour moi" })
  const [{ id, owner_id }] = entries
  await logOut(page)
  await visitAsAdmin(page, `/users/${owner_id}/health?entry=${id}`)
  await expect(sheet(page)).toContainText("Rien que pour moi")
  await expect(button(page, "Supprimer")).toHaveCount(0)
  await expect(link(page, "Modifier")).toHaveCount(0)
})

test("an admin does not read what someone keeps private", async ({ page }) => {
  const { entries } = await openMyHealth(page, { notes: "Rien que pour moi" })
  const [{ id, owner_id }] = entries
  await callApi(page, "PATCH", "/users/me", { health_shared: false })
  await logOut(page)
  await visitAsAdmin(page, `/users/${owner_id}/health?entry=${id}`)
  await expect(
    page.getByText("Personne d'autre ne peut les lire.")
  ).toBeVisible()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(page.getByText("Rien que pour moi")).toHaveCount(0)
  await expect(tab(page, "Santé")).toHaveAccessibleName("Santé")
})

test("the address of an entry opens it for its owner, on their own page", async ({
  page,
}) => {
  const { entries, email } = await openMyHealth(page, { notes: "À moi" })
  const [{ id, owner_id }] = entries
  await page.goto(`/users/${owner_id}/health?entry=${id}`)
  await expect(page).toHaveURL(`/me/health?entry=${id}`)
  await expect(sheet(page)).toContainText("À moi")

  await logOutFrom(page)
  await page.goto("/register")
  await signUp(page)
  // Neither to read nor to edit on the page of someone else.
  for (const action of ["entry", "edit"]) {
    await page.goto(`/me/health?${action}=${id}`)
    await expect(card(page, FIRST)).toBeVisible()
    await expect(page.getByRole("dialog")).toHaveCount(0)
  }

  await logOut(page)
  await page.goto(`/login?next=${encodeURIComponent(`/me/health?edit=${id}`)}`)
  await logIn(page, email)
  await expect(page.getByLabel("Autres remarques")).toHaveValue("À moi")
})

test.describe("on a phone, in English", () => {
  test.use({
    locale: "en-GB",
    viewport: { width: 360, height: 640 },
    hasTouch: true,
    isMobile: true,
  })

  test("nothing sticks out, from the menu to the entry", async ({ page }) => {
    await page.goto("/register")
    await page
      .getByLabel("Username")
      .fill(`Test ${crypto.randomUUID()}`.slice(0, 18))
    await page.getByLabel("E-mail").fill(`${crypto.randomUUID()}@example.com`)
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
    await button(page, "Create my account").tap()
    await button(page, "Open the profile menu").tap()
    await page.getByRole("menuitem", { name: "Fill in my health entry" }).tap()
    await expect(page).toHaveURL("/me/health?add")

    /** What is wider than its place, on the page and in the form. */
    const tooWide = () =>
      page.evaluate(() =>
        [document.documentElement, ...document.querySelectorAll("form *")]
          .filter(
            ({ scrollWidth, clientWidth }) =>
              clientWidth > 1 && scrollWidth > clientWidth + 1
          )
          .map((element) => element.outerHTML.slice(0, 200))
      )
    await score(page, "Stress, anxiety", 10).tap()
    await page.getByRole("radio", { name: "Yes" }).tap()
    await button(page, "Shoulders").tap()
    await page.getByLabel("Other notes").fill("a".repeat(300))
    expect(await tooWide()).toEqual([])
    await button(page, "Save").tap()
    await expect(page).toHaveURL("/me/health")
    await expect(card(page, "Soreness: Shoulders")).toBeVisible()
    expect(await tooWide()).toEqual([])

    await card(page, "Soreness: Shoulders").tap()
    await expect(
      page.getByRole("dialog").getByText("10 out of 10")
    ).toBeVisible()
    expect(await tooWide()).toEqual([])
  })

  test("the tab that is open is whole, when they are too wide", async ({
    page,
  }) => {
    await page.route(`${API}/users/me`, async (route) => {
      if (route.request().method() !== "GET") return route.fallback()
      const response = await route.fetch()
      const me = await response.json()
      const counts = {
        supplements_count: 120,
        meals_count: 104,
        diet_days_count: 48,
      }
      await route.fulfill({ response, json: { ...me, ...counts } })
    })
    await page.goto("/register?next=/me/health")
    await page
      .getByLabel("Username")
      .fill(`Test ${crypto.randomUUID()}`.slice(0, 18))
    await page.getByLabel("E-mail").fill(`${crypto.randomUUID()}@example.com`)
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
    await button(page, "Create my account").tap()
    const tabs = page
      .getByRole("navigation", { name: "Sections of the profile" })
      .getByRole("link")
    await expect(tabs.first()).toContainText("120")
    await expect(tabs.last()).toBeInViewport({ ratio: 1 })
    await expect(tabs.first()).not.toBeInViewport({ ratio: 1 })
  })
})

/** Closes what is open above the page before. */
async function logOutFrom(page: Page) {
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await logOut(page)
}

test("the older entries come with a button", async ({ page }) => {
  const { entries } = await openMyHealth(page, { notes: "Fiche 0" })
  // Nobody can fill in that many days at once.
  const items = Array.from({ length: 14 }, (_, index) => ({
    ...entries[0],
    id: index === 0 ? entries[0].id : crypto.randomUUID(),
    starts_on: dayInParis(index),
    notes: `Fiche ${index}`,
  }))
  let isOff = false
  await page.route(`${API}/users/me/health-entries?*`, (route) => {
    const { searchParams } = new URL(route.request().url())
    const offset = Number(searchParams.get("offset"))
    if (isOff && offset > 0) return route.abort()
    const limit = Number(searchParams.get("limit"))
    return route.fulfill({
      json: { items: items.slice(offset, offset + limit), total: items.length },
    })
  })
  await page.reload()
  await expect(tab(page, "Santé")).toHaveAccessibleName(/^Santé\s14$/)
  await expect(card(page, "Fiche 11")).toBeVisible()
  await expect(card(page, "Fiche 12")).toHaveCount(0)

  isOff = true
  await button(page, "Voir les fiches plus anciennes").click()
  await expect(page.getByText(NETWORK_ERROR)).toBeVisible()
  await expect(card(page, "Fiche 11")).toBeVisible()
  isOff = false
  await button(page, "Réessayer").click()
  await expect(card(page, "Fiche 13")).toBeVisible()
  await expect(button(page, "Voir les fiches plus anciennes")).toHaveCount(0)
})

test("today is offered as long as it is missing", async ({ page }) => {
  await openMyHealth(page)
  await fillIn(page, 1)
  await page.reload()
  await expect(card(page, TODAY)).toBeVisible()
})

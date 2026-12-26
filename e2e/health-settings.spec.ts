import { expect, test, type Page } from "@playwright/test"

import {
  API,
  callApi,
  dayInParis,
  holdAnswer,
  logIn,
  logOut,
  signUp,
} from "./helpers.ts"
import { button, comeBack, question, toast } from "./my-page.ts"

test.use({ locale: "fr-FR" })

type Me = { health_frequency: string; health_shared: boolean }

const NETWORK_ERROR = "Impossible de joindre le serveur. Vérifie ta connexion."

const frequency = (page: Page, name: "Quotidienne" | "Hebdomadaire") =>
  page
    .getByRole("radiogroup", { name: "Fréquence des fiches Santé" })
    .getByRole("radio", { name })
const sharing = (page: Page) =>
  page.getByRole("switch", { name: "Partager mes fiches Santé" })
const readMe = (page: Page) => callApi<Me>(page, "GET", "/users/me")
const fillIn = (page: Page, daysAgo = 0) =>
  callApi(page, "POST", "/health-entries", {
    period: "day",
    starts_on: dayInParis(daysAgo),
    fatigue_level: 4,
  })

/** A new member on this page. */
async function openSettings(page: Page) {
  await page.goto("/register?next=/settings")
  const member = await signUp(page)
  await expect(sharing(page)).toBeVisible()
  return member
}

test("an entry a day, shared, until the member chooses something else", async ({
  page,
}) => {
  await openSettings(page)
  await expect(frequency(page, "Quotidienne")).toBeChecked()
  await expect(sharing(page)).toBeChecked()
  await expect(sharing(page)).toHaveAccessibleDescription(
    "Les membres connectés lisent toutes tes fiches, passées et à venir."
  )

  await frequency(page, "Hebdomadaire").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  await expect(frequency(page, "Hebdomadaire")).toBeChecked()
  expect(await readMe(page)).toMatchObject({ health_frequency: "weekly" })
  await page.reload()
  await expect(frequency(page, "Hebdomadaire")).toBeChecked()
})

test("a frequency that could not be saved comes back", async ({ page }) => {
  await openSettings(page)
  await page.route(`${API}/users/me`, (route) => route.abort())
  await frequency(page, "Hebdomadaire").click()
  await expect(toast(page, NETWORK_ERROR)).toBeVisible()
  await expect(frequency(page, "Quotidienne")).toBeChecked()
})

test("the entries become private at once, and are only shared again after a question", async ({
  page,
}) => {
  await openSettings(page)
  await fillIn(page)
  await sharing(page).press("Space")
  await expect(sharing(page)).not.toBeChecked()
  await expect(
    toast(page, "Toutes tes fiches Santé sont privées")
  ).toBeVisible()
  await expect(sharing(page)).toHaveAccessibleDescription(
    "Toutes tes fiches sont privées, passées et à venir."
  )
  expect(await readMe(page)).toMatchObject({ health_shared: false })
  // Written in private, on another device.
  await fillIn(page, 1)

  await sharing(page).click()
  await expect(question(page)).toContainText("tes 2 fiches")
  await expect(button(page, "Annuler")).toBeFocused()
  await button(page, "Annuler").click()
  await expect(question(page)).toHaveCount(0)
  await expect(sharing(page)).toBeFocused()
  await expect(sharing(page)).not.toBeChecked()
  expect(await readMe(page)).toMatchObject({ health_shared: false })

  await sharing(page).click()
  await page.route(`${API}/users/me`, (route) => route.abort(), { times: 1 })
  await button(page, "Partager").click()
  await expect(toast(page, NETWORK_ERROR)).toBeVisible()
  await expect(question(page)).toBeVisible()
  const letGo = await holdAnswer(page, "PATCH", /\/users\/me$/)
  await button(page, "Partager").click()
  // Too late to say no.
  await expect(button(page, "Annuler")).toBeDisabled()
  await page.keyboard.press("Escape")
  await expect(question(page)).toBeVisible()
  letGo()
  await expect(question(page)).toHaveCount(0)
  await expect(
    toast(page, "Toutes tes fiches Santé sont partagées")
  ).toBeVisible()
  await expect(sharing(page)).toBeChecked()
  expect(await readMe(page)).toMatchObject({ health_shared: true })
})

test("without any entry, there is nothing to ask", async ({ page }) => {
  await openSettings(page)
  await sharing(page).click()
  await toast(page, "Toutes tes fiches Santé sont privées").waitFor()
  await expect(sharing(page)).not.toBeChecked()

  await page.route(`${API}/users/me/health-entries?*`, (route) => route.abort())
  await sharing(page).click()
  await expect(toast(page, NETWORK_ERROR)).toBeVisible()
  await expect(sharing(page)).not.toBeChecked()
  await page.unroute(`${API}/users/me/health-entries?*`)

  // A second click while the first one waits changes nothing.
  const letGo = await holdAnswer(page, "GET", /\/health-entries\?/)
  await sharing(page).click()
  await sharing(page).click()
  letGo()
  await expect(toast(page, "Tes fiches Santé seront partagées")).toBeVisible()
  await expect(sharing(page)).toBeChecked()
  expect(await readMe(page)).toMatchObject({ health_shared: true })
})

test("an older answer never takes the place of what was just chosen", async ({
  page,
}) => {
  await openSettings(page)

  // The page was asking for the profile when the member stopped sharing.
  const letGo = await holdAnswer(page, "GET", /\/users\/me$/)
  await comeBack(page)
  await sharing(page).click()
  await toast(page, "Toutes tes fiches Santé sont privées").waitFor()
  letGo()
  await expect.poll(() => readMe(page)).toMatchObject({ health_shared: false })
  await expect(sharing(page)).not.toBeChecked()

  // The answer about the frequency comes after the one about the sharing.
  const letGoSecond = await holdAnswer(page, "PATCH", /\/users\/me$/)
  await frequency(page, "Hebdomadaire").click()
  await sharing(page).click()
  await toast(page, "Tes fiches Santé seront partagées").waitFor()
  letGoSecond()
  await toast(page, "Modifications enregistrées").waitFor()
  await expect(sharing(page)).toBeChecked()
  await expect(frequency(page, "Hebdomadaire")).toBeChecked()
  expect(await readMe(page)).toMatchObject({
    health_shared: true,
    health_frequency: "weekly",
  })
})

test("the address of the section shows it", async ({ page, context }) => {
  const { email } = await openSettings(page)
  const phone = { width: 360, height: 640 }
  // Each one in its tab: a page that opens again goes back where it was.
  const [settings, section] = [await context.newPage(), await context.newPage()]
  await settings.setViewportSize(phone)
  await settings.goto("/settings")
  await expect(sharing(settings)).toBeVisible()
  await expect(sharing(settings)).not.toBeInViewport()

  const title = section.getByRole("heading", { name: "Santé" })
  await section.setViewportSize(phone)
  await section.goto("/settings#health")
  await expect(sharing(section)).toBeInViewport()
  await expect(title).toBeInViewport({ ratio: 1 })

  // After logging in too.
  await logOut(page)
  const visitor = await context.newPage()
  await visitor.setViewportSize(phone)
  await visitor.goto("/settings#health")
  await expect(visitor).toHaveURL(/\/login\?next=/)
  await logIn(visitor, email)
  await expect(visitor).toHaveURL("/settings#health")
  await expect(sharing(visitor)).toBeInViewport()
})

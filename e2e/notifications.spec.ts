import { expect, test, type Page } from "@playwright/test"

import {
  API,
  buy,
  callApi,
  logOut,
  sendReminders,
  signUp,
  SUPPLEMENT,
} from "./helpers.ts"
import {
  button,
  card,
  openMyProfile,
  question,
  sheet,
  toast,
} from "./my-page.ts"

test.use({ locale: "fr-FR" })

const bell = (page: Page) =>
  page.getByRole("button", { name: /^Notifications/ })
const list = (page: Page) => page.getByRole("dialog", { name: "Notifications" })
const items = (page: Page) => list(page).getByRole("article")

/** A new member who wants reminders, with supplements that run out in 5 days. */
async function openWithReminders(page: Page, ...supplements: object[]) {
  const added = await openMyProfile(page, ...supplements)
  await callApi(page, "PATCH", "/users/me", { restock_reminders_enabled: true })
  for (const { id } of added) await buy(page, id, 10)
  await sendReminders(page)
  return added
}

test("a reminder appears when the list opens, and leads to the stock", async ({
  page,
}) => {
  const [{ id }] = await openMyProfile(page, { name: "Zinc" })
  await buy(page, id, 10)
  await page.goto("/")
  await expect(bell(page)).toHaveAccessibleName("Notifications, 0 non lue")
  // Not before: another test may start the reminders of everyone.
  await callApi(page, "PATCH", "/users/me", { restock_reminders_enabled: true })
  await sendReminders(page)

  await bell(page).click()
  await expect(items(page)).toHaveCount(1)
  await expect(items(page)).toContainText(/Zinc\s: pense à en racheter/)
  await expect(items(page)).toContainText("la rupture de stock est estimée au")
  await expect(items(page)).toContainText("aujourd'hui")
  await expect(bell(page)).toHaveText("1")

  await items(page).getByRole("link", { name: "Zinc" }).click()
  await expect(page).toHaveURL(`/me?supplement=${id}&tab=stock`)
  await expect(sheet(page)).toContainText("Il te reste10 gélules")
  await expect(page.getByText("pense à en racheter")).toBeHidden()

  // Closing the sheet stays on the profile. The reminder is read.
  await button(page, "Fermer").click()
  await expect(page).toHaveURL("/me")
  await expect(bell(page)).toHaveAccessibleName("Notifications, 0 non lue")
  await bell(page).click()
  await expect(items(page)).toHaveCount(1)
  await expect(button(page, "Marquer comme lue")).toBeHidden()
})

test("an unread reminder helps to buy again", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await openWithReminders(page, {
    name: "Zinc",
    purchase_url: "https://www.shop.example/zinc",
    affiliate_code: "CAMILLE10",
  })
  await bell(page).click()

  const link = items(page).getByRole("link", {
    name: "Racheter",
    exact: true,
  })
  await expect(link).toHaveAttribute("href", "https://www.shop.example/zinc")
  await expect(link).toHaveAttribute("target", "_blank")
  await button(page, "Copier le code CAMILLE10").click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "CAMILLE10"
  )

  await button(page, "Marquer comme lue").click()
  await expect(bell(page)).toHaveAccessibleName("Notifications, 0 non lue")
  await expect(items(page)).toHaveCount(1)
  await expect(link).toBeHidden()
  await expect(button(page, "Copier le code CAMILLE10")).toBeHidden()
  await expect(button(page, "Tout marquer comme lu")).toBeHidden()
})

test("a deleted notification does not come back", async ({ page }) => {
  await openWithReminders(page, { name: "Zinc" }, { name: "Fer" })
  await bell(page).click()
  await expect(items(page)).toHaveCount(2)

  await items(page)
    .filter({ hasText: "Zinc" })
    .getByRole("button", { name: "Supprimer" })
    .click()
  await expect(items(page)).toHaveCount(1)
  await expect(items(page)).toContainText("Fer")
  await expect(bell(page)).toHaveText("1")

  await button(page, "Supprimer").click()
  await expect(list(page)).toContainText("Rien pour l'instant")
  await expect(list(page)).toContainText("On te préviendra une semaine avant")
  await sendReminders(page)
  await page.reload()
  await expect(bell(page)).toHaveAccessibleName("Notifications, 0 non lue")
})

test("everything is marked as read, even what is not loaded", async ({
  page,
}) => {
  await openMyProfile(page)
  await callApi(page, "PATCH", "/users/me", { restock_reminders_enabled: true })
  const names = Array.from({ length: 23 }, (_, index) => `N${index}`)
  await Promise.all(
    names.map(async (name) => {
      const body = { ...SUPPLEMENT, name }
      const { id } = await callApi<{ id: string }>(
        page,
        "POST",
        "/supplements",
        body
      )
      await buy(page, id, 10)
    })
  )
  await sendReminders(page)

  await bell(page).click()
  await expect(bell(page)).toHaveAccessibleName("Notifications, 23 non lues")
  await expect(bell(page)).toHaveText("9+")
  await expect(items(page)).toHaveCount(20)
  // A long list scrolls inside, and stays below the bell.
  const { y, height } = (await bell(page).boundingBox())!
  expect((await list(page).boundingBox())!.y).toBeGreaterThan(y + height)

  // As if they did not all fit in one answer of the API.
  await page.route(/unread_only=true/, (route) =>
    route.continue({ url: route.request().url().replace("=100", "=10") })
  )
  await button(page, "Tout marquer comme lu").click()
  await expect(bell(page)).toHaveAccessibleName("Notifications, 0 non lue")
  await expect(bell(page)).toHaveText("")

  await button(page, "Voir plus").click()
  await expect(items(page)).toHaveCount(23)
  await expect(button(page, "Voir plus")).toBeHidden()
  await expect(button(page, "Marquer comme lue")).toHaveCount(0)
})

test("the reminders can be turned on from the empty list", async ({ page }) => {
  await openMyProfile(page)
  await bell(page).click()
  await expect(list(page)).toContainText(
    "Active les rappels : on te préviendra"
  )

  await button(page, "Activer les rappels").click()
  await expect(button(page, "Activer les rappels")).toBeHidden()
  await expect(list(page)).toContainText("On te préviendra une semaine avant")
  await page.reload()
  await bell(page).click()
  await expect(list(page)).toContainText("On te préviendra une semaine avant")
})

test("the reminders of a supplement go away with it", async ({ page }) => {
  await openWithReminders(page, { name: "Zinc" })
  await page.reload()
  await expect(bell(page)).toHaveText("1")

  await card(page, "Zinc").click()
  await button(page, "Supprimer").click()
  await question(page).getByRole("button", { name: "Supprimer" }).click()

  await expect(card(page, "Zinc")).toBeHidden()
  await expect(bell(page)).toHaveAccessibleName("Notifications, 0 non lue")
})

test("the bell asks again every 5 minutes", async ({ page }) => {
  const [{ id }] = await openMyProfile(page, { name: "Zinc" })
  await buy(page, id, 10)
  await page.clock.install()
  await page.goto("/")
  await expect(bell(page)).toHaveAccessibleName("Notifications, 0 non lue")
  await callApi(page, "PATCH", "/users/me", { restock_reminders_enabled: true })
  await sendReminders(page)

  await page.clock.runFor("04:50")
  await expect(bell(page)).toHaveText("")
  await page.clock.runFor("00:15")
  await expect(bell(page)).toHaveText("1")
})

test("what fails says why, and can be tried again", async ({ page }) => {
  await openWithReminders(page, { name: "Zinc" })
  let isBroken = true
  await page.route(`${API}/notifications**`, (route) =>
    isBroken ? route.fulfill({ status: 500, json: {} }) : route.continue()
  )
  await page.reload()
  await bell(page).click()
  const alert = list(page).getByRole("alert")
  await expect(alert).toContainText("Quelque chose n'a pas marché.")
  isBroken = false
  await button(page, "Réessayer").click()
  await expect(items(page)).toHaveCount(1)
  await expect(alert).toBeHidden()

  await page.route(`${API}/notifications/*/read`, (route) => route.abort())
  await button(page, "Marquer comme lue").click()
  await expect(
    toast(page, "Impossible de joindre le serveur. Vérifie ta connexion.")
  ).toBeVisible()
  await expect(button(page, "Marquer comme lue")).toBeEnabled()
  await expect(bell(page)).toHaveText("1")
})

test("one that was deleted meanwhile does not stop the others", async ({
  page,
}) => {
  await openWithReminders(page, { name: "Zinc" }, { name: "Fer" })
  let refusals = 0
  await page.route(`${API}/notifications/*/read`, (route) =>
    refusals++ === 0
      ? route.fulfill({ status: 404, json: { code: "not_found" } })
      : route.continue()
  )
  await bell(page).click()
  await expect(bell(page)).toHaveText("2")

  await button(page, "Tout marquer comme lu").click()
  await expect(bell(page)).toHaveText("1")
  await expect(button(page, "Tout marquer comme lu")).toBeEnabled()
  // At once: a message goes away by itself after a few seconds.
  expect(await toast(page, "Ça n'existe plus.").count()).toBe(0)
})

test("one that was deleted in another tab goes away", async ({
  page,
  context,
}) => {
  await openWithReminders(page, { name: "Zinc" })
  await bell(page).click()
  await expect(items(page)).toHaveCount(1)
  const other = await context.newPage()
  await other.goto("/")
  await bell(other).click()
  await button(other, "Supprimer").click()
  await expect(items(other)).toContainText("Rien pour l'instant")

  await button(page, "Marquer comme lue").click()
  await expect(toast(page, "Ça n'existe plus.")).toBeVisible()
  await expect(items(page)).toContainText("Rien pour l'instant")
})

test("a purchase link that is not a web page is not shown", async ({
  page,
}) => {
  await openWithReminders(page, { name: "Zinc", affiliate_code: "CAMILLE10" })
  await page.route(`${API}/notifications?*`, async (route) => {
    const response = await route.fetch()
    const json = await response.json()
    json.items[0].purchase_url = "javascript:alert(1)"
    await route.fulfill({ response, json })
  })
  await page.reload()
  await bell(page).click()

  await expect(button(page, "Copier le code CAMILLE10")).toBeVisible()
  await expect(items(page).getByRole("link")).toHaveCount(1)
  // A request may still be on its way: it must not outlive the test.
  await page.unrouteAll({ behavior: "wait" })
})

test("someone who logs in does not see the notifications of another", async ({
  page,
}) => {
  await openWithReminders(page, { name: "Zinc" })
  await page.reload()
  await expect(bell(page)).toHaveText("1")
  await logOut(page)
  await expect(bell(page)).toBeHidden()

  // Without an answer, the bell can only show what the site kept.
  await page.route(`${API}/notifications?*`, () => {})
  await page.getByRole("link", { name: "Créer un compte" }).click()
  await signUp(page)
  await bell(page).click()
  await expect(list(page)).toBeVisible()
  await expect(bell(page)).toHaveText("")
  await expect(items(page).getByRole("link")).toHaveCount(0)
})

test.describe("on a phone, in English", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })

  test("a reminder is written again from its supplement", async ({ page }) => {
    const [{ id }] = await openWithReminders(page, { name: "Zinc" })
    await page.evaluate(() => localStorage.setItem("wdawt-language", "en"))
    await page.goto("/")
    await bell(page).tap()
    await expect(items(page)).toContainText("Zinc: time to buy more")
    await expect(items(page)).toContainText("See what you have left")
    await expect(items(page)).toContainText("today")
    await expect(items(page).locator("[lang=fr]")).toHaveCount(0)
    await items(page).getByRole("link", { name: "Zinc" }).tap()
    await expect(page).toHaveURL(`/me?supplement=${id}&tab=stock`)
    await expect(sheet(page)).toContainText("You have left10 capsules")

    // Without the name of the supplement, the French text says its language.
    await page.route(`${API}/users/me/supplements`, (route) =>
      route.fulfill({ json: [] })
    )
    await page.goto("/")
    await bell(page).tap()
    await expect(items(page).locator("[lang=fr]")).toContainText(
      "pense à en racheter"
    )
  })
})

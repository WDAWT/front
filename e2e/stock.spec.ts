import { expect, test, type Page } from "@playwright/test"

import {
  API,
  buy,
  callApi,
  dayInParis,
  inFrench,
  pullDown,
  SUPPLEMENT,
} from "./helpers.ts"
import {
  button,
  card,
  form,
  openMyProfile,
  question,
  sheet,
  toast,
} from "./my-page.ts"

test.use({ locale: "fr-FR" })

const purchases = (page: Page) => sheet(page).getByRole("rowheader")

const LONG = { day: "numeric", month: "long", year: "numeric" } as const

/** « 3 décembre 2026 » */
const inWords = (day: string) => inFrench(day, LONG)

test("the first purchase gives a stock and a date", async ({ page }) => {
  await openMyProfile(page, { name: "Zinc" })
  await expect(card(page, "Zinc")).toContainText("Aucun achat noté")

  // Nothing to read there without a purchase: the card leads to the stock.
  await card(page, "Zinc").click()
  await expect(page).toHaveURL(/&tab=stock$/)
  await expect(sheet(page)).toContainText("Note ton premier achat")
  await expect(sheet(page)).toContainText("Quantitégélules")
  await expect(page.getByLabel("Date d'achat")).toHaveValue(dayInParis())
  await expect(page.getByLabel("Quantité")).toHaveValue("")

  await page.getByLabel("Quantité").fill("60")
  await page.keyboard.press("Enter")

  // 60 capsules, 2 a day.
  await expect(sheet(page)).toContainText(
    "Il te reste60 gélulesestimation du jour"
  )
  await expect(sheet(page)).toContainText("dans 30 jours")
  await expect(purchases(page)).toHaveText([inWords(dayInParis())])
  await expect(page.getByLabel("Quantité")).toHaveValue("60")
  await button(page, "Fermer").click()
  await expect(card(page, "Zinc")).toContainText("Reste 60 gélules")
})

test("only the chosen days use the stock", async ({ page }) => {
  const [{ id }] = await openMyProfile(page, { name: "Vitamine D3" })
  await buy(page, id, 4)
  await page.goto(`/me?edit=${id}`)
  await expect(form(page)).toBeVisible()

  // Only tomorrow's day: 2 capsules tomorrow, 2 in 8 days, and nothing left in 15 days.
  const tomorrow = inFrench(dayInParis(-1), { weekday: "long" })
  for (const day of await form(page)
    .getByRole("group", { name: "Jours de prise" })
    .getByRole("button")
    .all()) {
    if ((await day.getAttribute("aria-label")) !== tomorrow) await day.click()
  }
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()

  await page.goto(`/me?supplement=${id}&tab=stock`)
  const vitamin = sheet(page, "Vitamine D3")
  await expect(vitamin).toContainText("Il te reste4 gélules")
  await expect(vitamin).toContainText("dans 15 jours")
})

test("purchases go from the latest to the oldest", async ({ page }) => {
  const [{ id }] = await openMyProfile(page, { name: "Zinc" })
  await buy(page, id, 90, dayInParis(40))
  await page.reload()
  await card(page, "Zinc").click()
  await expect(page.getByLabel("Quantité")).toHaveValue("90")

  await page.getByLabel("Date d'achat").fill(dayInParis(3))
  await page.getByLabel("Quantité").fill("60,5")
  await button(page, "Ajouter").click()

  await expect(purchases(page)).toHaveText([
    inWords(dayInParis(3)),
    inWords(dayInParis(40)),
  ])
  // The next one is like the last one, and today.
  await expect(page.getByLabel("Quantité")).toHaveValue("60,5")
  await expect(page.getByLabel("Date d'achat")).toHaveValue(dayInParis())
})

test("a deleted purchase can come back", async ({ page }) => {
  const [{ id }] = await openMyProfile(page, { name: "Zinc" })
  await buy(page, id, 60, dayInParis(3))
  await page.goto(`/me?supplement=${id}&tab=stock`)
  await expect(sheet(page)).toContainText("Il te reste54 gélules")

  await button(page, "Supprimer cet achat").click()
  await expect(toast(page, "Achat supprimé")).toBeVisible()
  await expect(purchases(page)).toHaveCount(0)
  await expect(sheet(page)).toContainText("Note ton premier achat")

  await page.getByRole("button", { name: "Annuler" }).click()
  await expect(purchases(page)).toHaveText([inWords(dayInParis(3))])
  await expect(sheet(page)).toContainText("Il te reste54 gélules")
  await expect(toast(page, "Achat supprimé")).toBeHidden()
})

test("a card opens what matters most", async ({ page }) => {
  const [low, ok, out] = await openMyProfile(
    page,
    { name: "Fer" },
    { name: "Zinc" },
    { name: "Iode" }
  )
  await buy(page, low.id, 10)
  await buy(page, ok.id, 60)
  await buy(page, out.id, 10, dayInParis(8))
  await page.reload()

  for (const [name, tab, text] of [
    ["Fer", "Stock et achats", "dans 5 jours"],
    ["Zinc", "Fiche", ""],
    ["Iode", "Stock et achats", "Il te reste0 gélule"],
  ]) {
    await card(page, name).click()
    await expect(
      sheet(page, name).getByRole("tab", { name: tab, selected: true })
    ).toBeVisible()
    await expect(sheet(page, name)).toContainText(text)
    await page.keyboard.press("Escape")
    await expect(sheet(page, name)).toBeHidden()
  }
})

test("a wrong purchase says why", async ({ page }) => {
  const [{ id }] = await openMyProfile(page, { name: "Zinc" })
  await page.goto(`/me?supplement=${id}&tab=stock`)
  const alert = sheet(page).getByRole("alert")

  await button(page, "Ajouter").click()
  await expect(alert).toHaveText("Vérifie la date et la quantité.")
  await expect(page.getByLabel("Quantité")).toHaveAttribute(
    "aria-invalid",
    "true"
  )

  await page.getByLabel("Quantité").fill("60")
  await expect(alert).toBeHidden()
  await page.getByLabel("Date d'achat").fill(dayInParis(-2))
  await button(page, "Ajouter").click()
  await expect(alert).toHaveText(
    "La date d'achat ne peut pas être dans le futur."
  )

  await page.route(`${API}/supplements/*/restocks`, (route) =>
    route.fulfill({ status: 422, json: { code: "invalid_quantity" } })
  )
  await page.getByLabel("Date d'achat").fill(dayInParis())
  await button(page, "Ajouter").click()
  await expect(alert).toHaveText("Vérifie la date et la quantité.")
  await expect(page.getByLabel("Quantité")).toHaveValue("60")
})

test("a purchase that was typed is not lost without asking", async ({
  page,
}) => {
  await openMyProfile(page, { name: "Zinc", timing: "Le matin" })
  await card(page, "Zinc").click()
  await page.getByLabel("Quantité").fill("60")

  // The other tab is still the same sheet.
  await page.getByRole("tab", { name: "Fiche" }).click()
  await expect(sheet(page)).toContainText("Le matin")
  await page.getByRole("tab", { name: "Stock et achats" }).click()
  await expect(page.getByLabel("Quantité")).toHaveValue("60")

  for (const leave of [
    () => page.goBack(),
    () => page.keyboard.press("Escape"),
    () => page.getByRole("link", { name: "Modifier", exact: true }).click(),
  ]) {
    await leave()
    await expect(question(page)).toContainText("Quitter sans enregistrer ?")
    await button(page, "Rester").click()
    await expect(question(page)).toBeHidden()
    await expect(page.getByLabel("Quantité")).toHaveValue("60")
  }
  await page.mouse.click(5, 300)
  await expect(question(page)).toBeHidden()
  await expect(sheet(page)).toBeVisible()

  await page.goBack()
  await button(page, "Quitter").click()
  await expect(sheet(page)).toBeHidden()
  await expect(page).toHaveURL("/me")

  // Once it is added, nothing asks any more.
  await card(page, "Zinc").click()
  await expect(page.getByLabel("Quantité")).toHaveValue("")
  await page.getByLabel("Quantité").fill("60")
  await button(page, "Ajouter").click()
  await expect(purchases(page)).toHaveCount(1)
  await page.goBack()
  await expect(sheet(page)).toBeHidden()
  await expect(question(page)).toBeHidden()
})

test("deleting a supplement does not ask about its purchase", async ({
  page,
}) => {
  await openMyProfile(page, { name: "Zinc" })
  await card(page, "Zinc").click()
  await page.getByLabel("Quantité").fill("60")

  await button(page, "Supprimer").click()
  await expect(question(page)).toHaveAccessibleName(/^Supprimer Zinc\s\?$/)
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(card(page, "Zinc")).toBeHidden()
  await expect(page).toHaveURL("/me")
})

test("adding a supplement leads to its first purchase", async ({ page }) => {
  await openMyProfile(page)
  await card(page, "Ajouter un complément").click()
  await page.getByLabel("Nom").fill("Zinc")
  await button(page, "Ajouter le complément").click()
  await button(page, "Noter un achat").click()

  await expect(sheet(page)).toContainText("Note ton premier achat")
  await expect(toast(page, "Complément ajouté")).toBeHidden()
  await page.goBack()
  await expect(sheet(page)).toBeHidden()
  await expect(page).toHaveURL("/me")
})

test("the offer of a purchase still works on another page", async ({
  page,
}) => {
  await openMyProfile(page)
  await card(page, "Ajouter un complément").click()
  await page.getByLabel("Nom").fill("Zinc")
  await button(page, "Ajouter le complément").click()
  await expect(form(page)).toBeHidden()
  await page.getByRole("link", { name: "Accueil", exact: true }).click()
  await expect(page).toHaveURL("/")

  await button(page, "Noter un achat").click()
  await expect(sheet(page)).toContainText("Note ton premier achat")
  await button(page, "Fermer").click()
  await expect(page).toHaveURL("/")
})

test("the reminders can be turned on", async ({ page }) => {
  const [{ id }] = await openMyProfile(page, { name: "Zinc" })
  await callApi(page, "PATCH", "/users/me", {
    restock_reminders_enabled: false,
  })
  await page.goto(`/me?supplement=${id}&tab=stock`)
  await expect(sheet(page)).toContainText("Les rappels sont désactivés.")

  await button(page, "Activer les rappels").click()
  await expect(sheet(page)).toContainText(
    "Rappel activé, une semaine avant la rupture."
  )
  await page.reload()
  await expect(sheet(page)).toContainText("Rappel activé")
})

test("without its purchases, the rest of the sheet still works", async ({
  page,
}) => {
  const [{ id }] = await openMyProfile(page, { name: "Zinc" })
  await buy(page, id, 60)
  let isBroken = true
  await page.route(`${API}/supplements/*/restocks`, (route) =>
    isBroken && route.request().method() === "GET"
      ? route.fulfill({ status: 500, json: {} })
      : route.continue()
  )
  await page.goto(`/me?supplement=${id}&tab=stock`)
  await expect(sheet(page).getByRole("alert")).toContainText(
    "Quelque chose n'a pas marché."
  )
  await expect(sheet(page)).toContainText("Il te reste60 gélules")

  isBroken = false
  await button(page, "Réessayer").click()
  await expect(purchases(page)).toHaveCount(1)
})

for (const timezoneId of ["America/Los_Angeles", "Pacific/Kiritimati"]) {
  test.describe(`in ${timezoneId}`, () => {
    test.use({ timezoneId })

    test("a purchase has the same date as everywhere", async ({ page }) => {
      const [{ id }] = await openMyProfile(page, { name: "Zinc" })
      await buy(page, id, 60, "2026-07-01")
      await page.goto(`/me?supplement=${id}&tab=stock`)

      await expect(purchases(page)).toHaveText(["1er juillet 2026"])
      await expect(page.getByLabel("Date d'achat")).toHaveValue(dayInParis())
    })
  })
}

test.describe("on a phone, in English", () => {
  test.use({
    locale: "en-GB",
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })

  test("a purchase is added, deleted and restored", async ({ page }) => {
    await page.goto("/register")
    await page
      .getByLabel("Username")
      .fill(`Test ${crypto.randomUUID()}`.slice(0, 18))
    await page.getByLabel("E-mail").fill(`${crypto.randomUUID()}@example.com`)
    await page.getByLabel("Password", { exact: true }).fill("a long password")
    await page.getByRole("button", { name: "Create my account" }).click()
    await expect(page).not.toHaveURL("/register")
    await callApi(page, "POST", "/supplements", {
      name: "Zinc",
      dose_amount: 1.5,
      dose_unit: "scoop",
      intakes_per_day: 1,
      weekdays: SUPPLEMENT.weekdays,
    })
    await page.goto("/me")
    await card(page, "Zinc").tap()
    await expect(sheet(page)).toContainText("Add your first purchase")
    await page.getByLabel("Quantity").fill("4.5")

    // Pulled down with a finger, it asks too, and comes back.
    await pullDown(sheet(page))
    await expect(question(page)).toContainText("Leave without saving?")
    await button(page, "Stay").tap()
    await expect(question(page)).toBeHidden()
    await expect(sheet(page)).toBeInViewport({ ratio: 0.9 })

    await button(page, "Add").tap()
    await expect(sheet(page)).toContainText("You have left4.5 scoops")
    await expect(sheet(page)).toContainText("in 3 days")
    await expect(purchases(page)).toHaveText([
      new Date(dayInParis()).toLocaleDateString("en-US", {
        ...LONG,
        timeZone: "UTC",
      }),
    ])

    await button(page, "Delete this purchase").tap()
    await expect(purchases(page)).toHaveCount(0)
    await button(page, "Undo").tap()
    await expect(purchases(page)).toHaveCount(1)
  })
})

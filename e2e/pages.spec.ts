import { expect, test } from "@playwright/test"

import { members, menu, signUp } from "./helpers.ts"

test.use({ locale: "fr-FR" })

/** From a thousand, there is a space between the figures. */
const COUNTED = /^Membres[\d\s]+$/

test("an unknown address shows the page not found, which leads to the members", async ({
  page,
}) => {
  await page.goto("/nothing/here")
  await expect(page.getByRole("heading")).toHaveText("Page introuvable")

  await page.getByRole("link", { name: "Revenir à l'accueil" }).click()

  await expect(page).toHaveURL("/")
  await expect(members(page)).toBeVisible()
})

test("the profile menu leads to the home page from any other one", async ({
  page,
}) => {
  await page.goto("/register")
  await signUp(page)

  for (const path of ["/me/meals", "/settings"]) {
    await page.goto(path)
    await menu(page).click()
    await page.getByRole("menuitem", { name: "Accueil", exact: true }).click()

    await expect(page).toHaveURL("/")
    await expect(page.getByRole("menu")).toBeHidden()
    await expect(members(page)).toBeVisible()
  }
})

test("when the API does not answer, the page says it and can try again", async ({
  page,
}) => {
  await page.route("**/api/v1/users?*", (route) => route.abort())
  await page.goto("/")
  const alert = page.getByRole("alert")
  await expect(alert).toContainText("Impossible de joindre le serveur.")

  await page.unroute("**/api/v1/users?*")
  await alert.getByRole("button", { name: "Réessayer" }).click()

  await expect(members(page)).toHaveText(COUNTED)
  await expect(alert).toBeHidden()
})

test("when the network comes back, the message goes away by itself", async ({
  page,
  context,
}) => {
  await page.goto("/")
  await expect(members(page)).toHaveText(COUNTED)
  await page.getByRole("link", { name: "Se connecter" }).click()
  // The address changes a little before the page.
  await expect(page.getByRole("heading", { name: "Connexion" })).toBeVisible()

  await context.setOffline(true)
  await page.goBack()
  // The latest days and the members each say it.
  const alerts = page.getByRole("alert")
  await expect(alerts).toContainText([
    "Impossible de joindre le serveur.",
    "Impossible de joindre le serveur.",
  ])
  await context.setOffline(false)

  await expect(alerts).toHaveCount(0)
})

test("a page with a bug keeps the bar, and can be loaded again", async ({
  page,
}) => {
  // The page cannot display a member who is not one.
  await page.route("**/api/v1/users?*", (route) =>
    route.fulfill({ json: { items: [null], total: 1 } })
  )
  await page.goto("/")
  const alert = page.getByRole("alert")
  await expect(alert).toContainText("Quelque chose n'a pas marché.")
  await expect(page.getByRole("banner")).toBeVisible()

  await page.unroute("**/api/v1/users?*")
  await alert.getByRole("button", { name: "Réessayer" }).click()

  await expect(members(page)).toHaveText(COUNTED)
})

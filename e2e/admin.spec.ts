import { expect, test, type Page } from "@playwright/test"

import {
  API,
  callApi,
  logIn,
  menu,
  PASSWORD,
  signUp,
  visitAsAdmin,
  visitProfile,
} from "./helpers.ts"
import { button, card, question, sheet, toast } from "./my-page.ts"

test.use({ locale: "fr-FR" })

const title = (page: Page) => page.getByRole("heading", { level: 1 })

test("an admin deletes an account, which is gone from the list", async ({
  page,
}) => {
  const { id, name } = await visitProfile(page, { name: "Zinc" })
  let members = [{ id, username: name, avatar_url: null }]
  let answer = () => {}
  let isReady = Promise.resolve()
  await page.route(`${API}/users?*`, async (route) => {
    await isReady
    await route.fulfill({ json: { items: members, total: members.length } })
  })
  await visitAsAdmin(page, "/")
  await card(page, name).click()

  await button(page, "Supprimer ce compte").click()
  await expect(question(page)).toContainText(`Supprimer le compte de ${name} ?`)
  await expect(button(page, "Annuler")).toBeFocused()
  await button(page, "Annuler").click()
  await expect(question(page)).toBeHidden()
  await expect(title(page)).toHaveText(name)

  members = []
  isReady = new Promise((resolve) => (answer = resolve))
  await button(page, "Supprimer ce compte").click()
  await button(page, "Supprimer").click()
  await expect(toast(page, "Compte supprimé")).toBeVisible()
  await expect(page).toHaveURL("/")
  await expect(title(page)).toHaveText("Membres")
  // Not even while the new list is coming.
  expect(await card(page, name).count()).toBe(0)
  answer()
  await expect(title(page)).toHaveText("Membres0")

  await page.goBack()
  await expect(title(page)).toHaveText("Membres0")
  await page.goto(`/users/${id}`)
  await expect(title(page)).toHaveText("Profil introuvable")
})

test("an admin deletes the supplement of someone else", async ({ page }) => {
  const { id } = await visitProfile(page, { name: "Zinc" }, { name: "Fer" })
  await visitAsAdmin(page, `/users/${id}`)

  await card(page, "Zinc").click()
  await sheet(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(question(page)).toContainText("Supprimer Zinc ?")
  await expect(button(page, "Annuler")).toBeFocused()
  await expect(sheet(page)).toBeHidden()
  await expect(page).toHaveURL(`/users/${id}`)

  await button(page, "Supprimer").click()
  await expect(toast(page, "Complément supprimé")).toBeVisible()
  await expect(question(page)).toBeHidden()
  await expect(card(page, "Zinc")).toHaveCount(0)
  await expect(card(page, "Fer")).toBeVisible()
  await expect(page.getByRole("main")).toContainText("1 complément")
})

test("only an admin sees these buttons, and not on their own page", async ({
  page,
}) => {
  const { id } = await visitProfile(page, { name: "Zinc" })
  const address = `/users/${id}`

  async function checkNoButton() {
    await card(page, "Zinc").click()
    await expect(sheet(page)).toBeVisible()
    await expect(page.getByRole("button", { name: /^Supprimer/ })).toHaveCount(
      0
    )
    await sheet(page).getByRole("button", { name: "Fermer" }).click()
    await expect(sheet(page)).toBeHidden()
    await expect(page.getByRole("button", { name: /^Supprimer/ })).toHaveCount(
      0
    )
  }

  await test.step("a visitor", checkNoButton)
  await test.step("a member", async () => {
    await page.goto(`/register?next=${address}`)
    await signUp(page)
    // The menu holds the profile, which says if this member is an admin.
    await menu(page).click()
    await expect(page.getByRole("menu")).toContainText("@example.com")
    await page.keyboard.press("Escape")
    await checkNoButton()
  })
  await test.step("an admin", async () => {
    await page.evaluate(() => localStorage.clear())
    await visitAsAdmin(page, address)
    await expect(button(page, "Supprimer ce compte")).toBeVisible()

    const me = await callApi<{ id: string }>(page, "GET", "/users/me")
    await page.goto(`/users/${me.id}`)
    await expect(page).toHaveURL("/me")
    await expect(card(page, "Modifier mon profil")).toBeVisible()
    await expect(button(page, "Supprimer ce compte")).toHaveCount(0)
  })
})

test("what is already deleted goes away from the page", async ({
  browser,
  page,
}) => {
  const owner = await browser.newPage({ locale: "fr-FR" })
  await owner.goto("/register")
  const { email } = await signUp(owner)
  const { id } = await callApi<{ id: string }>(owner, "GET", "/users/me")
  await owner.goto("/me?add")
  await owner.getByLabel("Nom").fill("Zinc")
  await button(owner, "Ajouter le complément").click()
  await expect(card(owner, "Zinc")).toBeVisible()
  await visitAsAdmin(page, `/users/${id}`)
  await card(page, "Zinc").click()
  await sheet(page).getByRole("button", { name: "Supprimer" }).click()

  await card(owner, "Zinc").click()
  await sheet(owner).getByRole("button", { name: "Supprimer" }).click()
  await button(owner, "Supprimer").click()
  await expect(card(owner, "Zinc")).toHaveCount(0)
  await button(page, "Supprimer").click()
  await expect(toast(page, "Ça n'existe plus. Recharge la page.")).toBeVisible()
  await expect(question(page)).toBeHidden()
  await expect(card(page, "Zinc")).toHaveCount(0)

  await button(page, "Supprimer ce compte").click()
  await owner.goto("/settings")
  await button(owner, "Supprimer mon compte").click()
  await button(owner, "Supprimer").click()
  await expect(owner).toHaveURL("/")
  await button(page, "Supprimer").click()
  await expect(title(page)).toHaveText("Profil introuvable")

  await owner.goto("/login")
  await logIn(owner, email, PASSWORD)
  await expect(owner.getByRole("alert")).toHaveText(
    "E-mail ou mot de passe incorrect."
  )
  await owner.close()
})

test("a failure is said, and the buttons follow the role", async ({ page }) => {
  const { id, name } = await visitProfile(page, { name: "Zinc" })
  await visitAsAdmin(page, `/users/${id}`)
  const deletion = `${API}/users/${id}`
  await button(page, "Supprimer ce compte").click()

  await page.route(deletion, (route) => route.abort(), { times: 1 })
  await button(page, "Supprimer").click()
  await expect(
    toast(page, "Impossible de joindre le serveur. Vérifie ta connexion.")
  ).toBeVisible()
  await expect(question(page)).toBeVisible()

  // Someone has just taken the role away.
  const me = await callApi<object>(page, "GET", "/users/me")
  await page.route(`${API}/users/me`, (route) =>
    route.fulfill({ json: { ...me, roles: ["user"] } })
  )
  await page.route(
    deletion,
    (route) => route.fulfill({ status: 403, json: { code: "forbidden" } }),
    { times: 1 }
  )
  await button(page, "Supprimer").click()
  await expect(toast(page, "Tu ne peux pas faire ça.")).toBeVisible()
  await expect(question(page)).toBeHidden()
  await expect(button(page, "Supprimer ce compte")).toHaveCount(0)
  await expect(title(page)).toHaveText(name)
})

test.describe("on a phone", () => {
  test.use({
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    isMobile: true,
  })

  test("an admin deletes a supplement, then the account, in English", async ({
    page,
  }) => {
    const { id, name } = await visitProfile(page, { name: "Zinc" })
    await visitAsAdmin(page, `/users/${id}`)
    await page.evaluate(() => localStorage.setItem("wdawt-language", "en"))
    await page.reload()
    await expect(button(page, "Delete this account")).toBeVisible()
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth
    )
    expect(width).toBe(320)

    await card(page, "Zinc").tap()
    await sheet(page).getByRole("button", { name: "Delete" }).tap()
    await expect(question(page)).toContainText("Delete Zinc?")
    await button(page, "Delete").tap()
    await expect(toast(page, "Supplement deleted")).toBeVisible()
    await expect(card(page, "Zinc")).toHaveCount(0)

    await button(page, "Delete this account").tap()
    await expect(question(page)).toContainText(name)
    await button(page, "Delete").tap()
    await expect(toast(page, "Account deleted")).toBeVisible()
    await expect(page).toHaveURL("/")
  })
})

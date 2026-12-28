import { expect, test, type Page } from "@playwright/test"

import {
  API,
  callApi,
  logIn,
  members,
  menu,
  PASSWORD,
  signUp,
  visitAsAdmin,
  visitProfile,
} from "./helpers.ts"
import {
  addDay,
  addFood,
  addMeal,
  addWorkout,
  button,
  card,
  link,
  question,
  sheet,
  tab,
  toast,
} from "./my-page.ts"

test.use({ locale: "fr-FR" })

const title = (page: Page) => page.getByRole("heading", { level: 1 })

test("an admin deletes an account, which is gone from the list", async ({
  page,
}) => {
  const { id, name } = await visitProfile(page, { name: "Zinc" })
  const member = {
    id,
    username: name,
    avatar_url: null,
    supplements_count: 1,
    meals_count: 0,
    diet_days_count: 0,
  }
  let everyone = [member]
  let answer = () => {}
  let isReady = Promise.resolve()
  await page.route(`${API}/users?*`, async (route) => {
    await isReady
    await route.fulfill({ json: { items: everyone, total: everyone.length } })
  })
  await visitAsAdmin(page, "/")
  await card(page, name).click()

  await button(page, "Supprimer ce compte").click()
  await expect(question(page)).toContainText(`Supprimer le compte de ${name} ?`)
  await expect(button(page, "Annuler")).toBeFocused()
  await button(page, "Annuler").click()
  await expect(question(page)).toBeHidden()
  await expect(title(page)).toHaveText(name)

  everyone = []
  isReady = new Promise((resolve) => (answer = resolve))
  await button(page, "Supprimer ce compte").click()
  await button(page, "Supprimer").click()
  await expect(toast(page, "Compte supprimé")).toBeVisible()
  await expect(page).toHaveURL("/")
  await expect(members(page)).toHaveText("Membres")
  // Not even while the new list is coming.
  expect(await card(page, name).count()).toBe(0)
  answer()
  await expect(members(page)).toHaveText("Membres0")

  await page.goBack()
  await expect(members(page)).toHaveText("Membres0")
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

  await button(page, "Supprimer").click()
  await expect(toast(page, "Complément supprimé")).toBeVisible()
  await expect(question(page)).toBeHidden()
  await expect(page).toHaveURL(`/users/${id}`)
  await expect(card(page, "Zinc")).toHaveCount(0)
  await expect(card(page, "Fer")).toBeVisible()
  await expect(tab(page, "Compléments")).toHaveText(/1$/)
})

test("an admin deletes the meal, the workout and the day of someone else", async ({
  page,
}) => {
  await page.goto("/register")
  await signUp(page)
  const { id } = await callApi<{ id: string }>(page, "GET", "/users/me")
  const food = await addFood(page, {})
  const foods = [{ food_id: food.id, quantity: 100 }]
  const meals = [
    await addMeal(page, { name: "Collation", foods }),
    await addMeal(page, { name: "Dîner", foods }),
  ]
  const workout = await addWorkout(page, {
    name: "Bras",
    tasks: [
      {
        method: "classic",
        exercises: [
          {
            name: "Curl",
            sets: [{ weight_kg: 12, reps: 10, rest_seconds: 90 }],
          },
        ],
      },
    ],
  })
  await addDay(page, {
    name: "Journée ON",
    kind: "diet_and_training",
    meals: meals.map(({ id }) => ({ time: "08:00", meal_id: id })),
    workout: { time: "18:00", workout_id: workout.id },
  })
  await page.evaluate(() => localStorage.clear())
  await visitAsAdmin(page, `/users/${id}/meals`)

  await card(page, "Collation").click()
  const meal = sheet(page, "Collation")
  await expect(meal.getByRole("link", { name: "Modifier" })).toHaveCount(0)
  await expect(meal.getByRole("link", { name: "Dupliquer" })).toHaveCount(0)
  await meal.getByRole("button", { name: "Supprimer" }).click()
  await expect(button(page, "Annuler")).toBeFocused()
  await button(page, "Supprimer").click()
  await expect(toast(page, "Repas supprimé")).toBeVisible()
  await expect(card(page, "Collation")).toHaveCount(0)
  await expect(tab(page, "Repas")).toHaveText(/1$/)

  await tab(page, "Séances").click()
  await card(page, "Bras").click()
  await expect(link(page, "Modifier")).toHaveCount(0)
  await expect(link(page, "Dupliquer")).toHaveCount(0)
  await button(page, "Supprimer").click()
  // Only its owner can pick another one.
  await expect(question(page)).toContainText(
    "La journée garde son heure d'entraînement. C'est définitif."
  )
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(toast(page, "Séance supprimée")).toBeVisible()
  await expect(card(page, "Bras")).toHaveCount(0)
  await expect(page.getByRole("main")).toContainText(
    "n'a pas encore créé de séance."
  )

  // The day has lost them too, and keeps the time of the workout.
  await tab(page, "Journées").click()
  await expect(card(page, "Journée ON")).toContainText(
    "1 repas et 1 séance, de 08:00 à 18:00"
  )
  await card(page, "Journée ON").click()
  await sheet(page, "Journée ON")
    .getByRole("button", { name: "Supprimer" })
    .click()
  await expect(question(page)).toContainText(
    "Ce que la journée contient reste sur le profil."
  )
  await button(page, "Supprimer").click()
  await expect(toast(page, "Journée supprimée")).toBeVisible()
  await expect(page).toHaveURL(`/users/${id}/days`)
  await expect(page.getByRole("main")).toContainText(
    "n'a pas encore créé de journée."
  )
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
  // The question hides the page: without its card, the answer may still be on its way.
  await expect(toast(owner, "Complément supprimé")).toBeVisible()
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

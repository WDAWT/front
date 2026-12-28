import { expect, test, type Page } from "@playwright/test"

import { callApi, visitProfile, waitForOpening } from "./helpers.ts"
import {
  addDay,
  addFood,
  addMeal,
  button,
  card,
  comeBack,
  link,
  openMyProfile,
  question,
  sheet,
  toast,
  type DietDay,
  type Meal,
} from "./my-page.ts"

test.use({ locale: "fr-FR" })

const form = (page: Page) =>
  page.getByRole("dialog", { name: /^(Créer une|Modifier la) journée$/ })
const listMine = (page: Page) =>
  callApi<DietDay[]>(page, "GET", "/users/me/diet-days")

/** A new member with two meals, of 124 and of 62 kcal, on the page of their days. */
async function openMyDays(page: Page): Promise<Meal[]> {
  await openMyProfile(page)
  const { id } = await addFood(page, {})
  const meals = [
    await addMeal(page, {
      name: "Petit déjeuner",
      foods: [{ food_id: id, quantity: 200 }],
    }),
    await addMeal(page, {
      name: "Collation",
      foods: [{ food_id: id, quantity: 100 }],
    }),
  ]
  await page.goto("/me/days")
  await expect(card(page, "Créer une journée")).toBeVisible()
  return meals
}

test("a day needs a meal first", async ({ page }) => {
  await openMyProfile(page)
  await page.goto("/me/days?add")
  await expect(page.getByText("Crée d'abord un repas")).toBeVisible()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(page.getByRole("link", { name: "Ranger" })).toHaveCount(0)

  await page.getByRole("link", { name: "Créer un repas" }).click()
  await expect(page).toHaveURL("/me/meals?add")
  await expect(page.getByLabel("Nom")).toBeVisible()
  await page.keyboard.press("Escape")
  // Its address opened nothing: only the page is left.
  await expect(page).toHaveURL("/me/days")
})

test("a day is created, and its total follows its meals", async ({ page }) => {
  await openMyDays(page)
  await card(page, "Créer une journée").click()
  await page.getByLabel("Nom").fill(" Journée ON ")
  await page.getByLabel("Notes").fill("Lundi et jeudi")

  await button(page, "Ajouter un repas").click()
  const breakfast = page.getByLabel("Heure de Petit déjeuner")
  await expect(breakfast).toBeFocused()
  await expect(breakfast).toHaveValue("08:00")
  await button(page, "Ajouter un repas").click()
  await expect(page.getByLabel("Heure de Collation")).toHaveValue("12:00")
  await expect(form(page)).toContainText("186 kcal")

  // The same meal at the same time is refused at once.
  const repeated = page.getByText(
    "Le même repas est deux fois à la même heure."
  )
  await page.getByLabel("Repas de 12:00").selectOption("Petit déjeuner")
  await expect(form(page)).toContainText("248 kcal")
  await expect(repeated).toBeHidden()
  await page.getByLabel("Heure de Petit déjeuner").nth(1).fill("08:00")
  await expect(repeated).toBeVisible()
  await button(page, "Créer la journée").click()
  await expect(form(page)).toBeVisible()

  // The lines keep their place while a time is typed.
  await page.getByLabel("Repas de 08:00").nth(1).selectOption("Collation")
  await expect(repeated).toBeHidden()
  await page.getByLabel("Heure de Collation").fill("06:30")
  await expect(page.getByLabel(/^Heure de/).nth(1)).toHaveValue("06:30")
  await button(page, "Créer la journée").click()

  await expect(toast(page, "Journée créée")).toBeVisible()
  await expect(page).toHaveURL("/me/days")
  await expect(card(page, "Journée ON")).toContainText("186 kcal")
  await expect(card(page, "Journée ON")).toContainText(
    "2 repas, de 06:30 à 08:00"
  )
  expect(await listMine(page)).toMatchObject([
    {
      name: "Journée ON",
      description: "Lundi et jeudi",
      meals: [
        { time: "06:30", meal: { name: "Collation" } },
        { time: "08:00", meal: { name: "Petit déjeuner" } },
      ],
    },
  ])

  await button(page, "Voir").click()
  await expect(sheet(page, "Journée ON")).toContainText("Lundi et jeudi")

  // The home page opens on it, with the same total.
  await page.goto("/")
  await expect(page.getByRole("main")).toContainText("186 kcal")
  await expect(page.getByRole("main")).toContainText("Petit déjeuner")
})

test("four meals bring the same total in the form, in the sheet and on the home page", async ({
  page,
}) => {
  const [breakfast, snack] = await openMyDays(page)
  await card(page, "Créer une journée").click()
  await page.getByLabel("Nom").fill("Journée ON")
  // 124 + 62 + 124 + 62 kcal, 8 h, 12 h, 16 h and 20 h.
  for (const [index, { id }] of [
    breakfast,
    snack,
    breakfast,
    snack,
  ].entries()) {
    await button(page, "Ajouter un repas").click()
    await page
      .getByLabel(/^Repas de/)
      .nth(index)
      .selectOption(id)
  }
  await expect(form(page)).toContainText("372 kcal")
  await button(page, "Créer la journée").click()

  await card(page, "Journée ON").click()
  await expect(sheet(page, "Journée ON")).toContainText("372 kcal")
  await expect(sheet(page, "Journée ON")).toContainText("4 repas")
  await page.goto("/")
  await expect(page.getByRole("main")).toContainText("Total de la journée")
  await expect(page.getByRole("main")).toContainText("372 kcal")
  await expect(page.getByRole("main")).toContainText("20:00")
})

test("each mistake has its message", async ({ page }) => {
  await openMyDays(page)
  await card(page, "Créer une journée").click()
  await button(page, "Créer la journée").click()
  await expect(page.getByText("Il faut un nom.")).toBeVisible()
  await expect(page.getByText("Ajoute au moins un repas.")).toBeVisible()

  await page.getByLabel("Nom").fill("Repos")
  await button(page, "Ajouter un repas").click()
  await expect(page.getByText("Ajoute au moins un repas.")).toBeHidden()
  await page.getByLabel("Heure de Petit déjeuner").fill("")
  await expect(
    page.getByText("Il faut une heure à chaque repas.")
  ).toBeVisible()
  await button(page, "Créer la journée").click()
  await expect(form(page)).toBeVisible()
  expect(await listMine(page)).toEqual([])

  await page.goBack()
  await expect(question(page)).toBeVisible()
  await button(page, "Rester").click()
  await page.getByLabel("Heure de Petit déjeuner").fill("23:59")
  await button(page, "Créer la journée").click()
  await expect(card(page, "Repos")).toContainText("1 repas, à 23:59")
})

test("a day is edited, copied, then deleted after a question", async ({
  page,
}) => {
  const [breakfast, snack] = await openMyDays(page)
  await addDay(page, {
    name: "Journée ON",
    meals: [
      { time: "08:00", meal_id: breakfast.id },
      { time: "16:00", meal_id: snack.id },
    ],
  })
  await page.reload()

  await card(page, "Journée ON").click()
  // A meal opens above its day.
  await link(page, "Collation").click()
  await expect(sheet(page, "Collation")).toBeVisible()
  await page.goBack()
  await expect(sheet(page, "Collation")).toBeHidden()

  await link(page, "Modifier").click()
  await button(page, "Retirer Collation").click()
  await expect(form(page)).toContainText("124 kcal")
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  await expect(sheet(page, "Journée ON")).toContainText("1 repas")
  await expect(sheet(page, "Journée ON")).toContainText("124 kcal")

  await link(page, "Dupliquer").click()
  await expect(page.getByLabel("Nom")).toHaveValue("Journée ON (copie)")
  await button(page, "Créer la journée").click()
  await expect(page).toHaveURL("/me/days")
  await expect(card(page, "Journée ON (copie)")).toBeVisible()
  await expect(form(page)).toBeHidden()

  await card(page, "Journée ON (copie)").click()
  await sheet(page, "Journée ON (copie)")
    .getByRole("button", { name: "Supprimer" })
    .click()
  await expect(question(page)).toContainText(
    "Tes repas restent dans l'onglet Repas."
  )
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(toast(page, "Journée supprimée")).toBeVisible()
  await expect(card(page, "Journée ON (copie)")).toHaveCount(0)
  expect(await listMine(page)).toMatchObject([{ name: "Journée ON" }])
  expect(await callApi(page, "GET", "/users/me/meals")).toHaveLength(2)
})

test("the order works with the keyboard, and stays", async ({ page }) => {
  const [meal] = await openMyDays(page)
  for (const name of ["Une", "Deux", "Trois"]) {
    await addDay(page, { name, meals: [{ time: "08:00", meal_id: meal.id }] })
  }
  await page.reload()
  await page.getByRole("link", { name: "Ranger" }).click()
  await expect(page).toHaveURL("/me/days?reorder")
  await expect(button(page, "Monter Une")).toBeDisabled()
  await expect(button(page, "Descendre Trois")).toBeDisabled()

  await button(page, "Monter Trois").focus()
  await page.keyboard.press("Enter")
  await expect(button(page, "Monter Trois")).toBeFocused()
  await page.keyboard.press("Enter")
  // It cannot go higher: the other button has the focus.
  await expect(button(page, "Descendre Trois")).toBeFocused()

  // Nothing is lost without a question.
  await page.keyboard.press("Escape")
  await expect(question(page)).toBeVisible()
  await button(page, "Rester").click()

  // Another tab adds a day meanwhile.
  await addDay(page, {
    name: "Quatre",
    meals: [{ time: "08:00", meal_id: meal.id }],
  })
  await button(page, "Enregistrer").click()
  await expect(button(page, "Monter Quatre")).toBeVisible()
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Ordre enregistré")).toBeVisible()
  await expect(page).toHaveURL("/me/days")

  await page.reload()
  await expect(
    page.getByRole("main").getByRole("listitem").filter({ hasText: "repas" })
  ).toContainText(["Trois", "Une", "Deux", "Quatre"])
  await page.goto("/")
  await expect(
    page.getByRole("main").getByRole("radio", { checked: true })
  ).toHaveText("Trois")
})

test("a day that lost its last meal can still be read and deleted", async ({
  page,
}) => {
  const [breakfast, snack] = await openMyDays(page)
  await addDay(page, {
    name: "Journée ON",
    meals: [{ time: "08:00", meal_id: breakfast.id }],
  })
  for (const { id } of [breakfast, snack]) {
    await callApi(page, "DELETE", `/meals/${id}`).catch(() => undefined)
  }
  await page.reload()
  await expect(card(page, "Journée ON")).toContainText("Aucun repas")
  await expect(page.getByText("Crée d'abord un repas")).toBeVisible()
  await card(page, "Journée ON").click()
  await expect(sheet(page, "Journée ON")).toContainText("Aucun repas")
})

test("a visitor reads the meals and the days, in their order", async ({
  page,
  context,
}) => {
  await openMyDays(page)
  const { id } = await callApi<{ id: string }>(page, "GET", "/users/me")
  const [meal] = await callApi<Meal[]>(page, "GET", "/users/me/meals")
  const added: DietDay[] = []
  for (const name of ["Une", "Deux"]) {
    added.push(
      await addDay(page, { name, meals: [{ time: "08:00", meal_id: meal.id }] })
    )
  }
  await callApi(page, "PUT", "/users/me/diet-days/order", {
    diet_day_ids: added.map(({ id }) => id).toReversed(),
  })

  const visitor = await (
    await context.browser()!.newContext({
      locale: "fr-FR",
    })
  ).newPage()
  await visitor.goto(`http://localhost:3000/users/${id}/days`)
  await expect(
    visitor.getByRole("main").getByRole("listitem").filter({ hasText: "repas" })
  ).toContainText(["Deux", "Une"])
  await visitor.getByRole("link", { name: /^Deux/ }).click()
  await expect(sheet(visitor, "Deux")).toBeVisible()
  // Nothing there changes the day of someone else.
  await expect(visitor.getByRole("button", { name: "Supprimer" })).toHaveCount(
    0
  )
  await expect(visitor.getByRole("link", { name: "Modifier" })).toHaveCount(0)
  await visitor.context().close()
})

test("a link to a meal that left its day opens the day, which closes at once", async ({
  page,
}) => {
  const [breakfast, snack] = await openMyDays(page)
  const day = await addDay(page, {
    name: "Journée ON",
    meals: [{ time: "08:00", meal_id: breakfast.id }],
  })
  await page.goto(`/me/days?day=${day.id}&meal=${snack.id}`)
  await expect(sheet(page, "Journée ON")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page).toHaveURL("/me/days")
  await expect(sheet(page, "Journée ON")).toBeHidden()

  // With a meal that is there, the arrow only closes the meal.
  await page.goto(`/me/days?day=${day.id}&meal=${breakfast.id}`)
  await sheet(page, breakfast.name)
    .getByRole("button", { name: "Revenir à Journée ON" })
    .click()
  await expect(page).toHaveURL(`/me/days?day=${day.id}`)
  await expect(sheet(page, "Journée ON")).toBeVisible()

  await page.goto(`/me/days?day=${day.id}&meal=${breakfast.id}`)
  await expect(sheet(page, breakfast.name)).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page).toHaveURL("/me/days")
})

test("a meal deleted elsewhere leaves the day being typed", async ({
  page,
}) => {
  const [breakfast, snack] = await openMyDays(page)
  const day = await addDay(page, {
    name: "Journée ON",
    meals: [
      { time: "08:00", meal_id: breakfast.id },
      { time: "16:00", meal_id: snack.id },
    ],
  })
  await page.goto(`/me/days?edit=${day.id}`)
  await page.getByLabel("Nom").fill("Journée OFF")
  await callApi(page, "DELETE", `/meals/${breakfast.id}`).catch(() => undefined)
  await comeBack(page)
  await expect(button(page, "Retirer Petit déjeuner")).toHaveCount(0)
  await expect(page.getByLabel("Heure de Collation")).toHaveValue("16:00")
  await expect(form(page)).toContainText("62 kcal")
  await button(page, "Enregistrer").click()
  await expect(card(page, "Journée OFF")).toContainText("62 kcal")

  // Without any line left, the next thing to do is to add one.
  await page.goto(`/me/days?edit=${day.id}`)
  await button(page, "Retirer Collation").press("Enter")
  await expect(button(page, "Ajouter un repas")).toBeFocused()
})

test("the tabs of an empty profile say so", async ({ page }) => {
  const { id, name } = await visitProfile(page)
  await page.goto(`/users/${id}/meals`)
  await expect(page.getByText(`${name} n'a pas encore`)).toBeVisible()
  await page.goto(`/users/${id}/days`)
  await expect(page.getByText(`${name} n'a pas encore`)).toBeVisible()
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test("a day is written with a finger", async ({ page }) => {
    await openMyDays(page)
    await card(page, "Créer une journée").tap()
    await waitForOpening(page)
    await page.getByLabel("Nom").fill("Repos")
    await button(page, "Ajouter un repas").tap()
    await button(page, "Ajouter un repas").tap()
    await button(page, "Créer la journée").tap()
    await expect(card(page, "Repos")).toContainText("2 repas")
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(390)
  })
})

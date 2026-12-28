import { expect, test, type Locator, type Page } from "@playwright/test"

import { textsInSystemFonts } from "../screens/fonts.ts"
import { API, callApi, holdAnswer, waitForOpening } from "./helpers.ts"
import {
  addDay,
  addFood,
  addMeal,
  button,
  card,
  comeBack,
  findFood,
  link,
  openMyProfile,
  question,
  sheet,
  toast,
  type Food,
  type Meal,
} from "./my-page.ts"

test.use({ locale: "fr-FR" })

const form = (page: Page) =>
  page.getByRole("dialog", { name: /^(Créer un|Modifier le) repas$/ })
const search = (page: Page) =>
  page.getByRole("combobox", { name: /^(Aliments|Foods)$/ })
/** The unit of a food has its own options. */
const results = (page: Page) => page.getByRole("listbox").getByRole("option")
const listMine = (page: Page) => callApi<Meal[]>(page, "GET", "/users/me/meals")

/** A new member with a whey that has a nutrition, on the page of their meals. */
async function openMyMeals(page: Page) {
  const [whey] = await openMyProfile(page, {
    name: "Whey native",
    dose_amount: 30,
    dose_unit: "gram",
    nutrition: { energy_kcal: 380, carbs: 5, protein: 80, fiber: 0, fat: 5 },
  })
  await page.getByRole("link", { name: "Repas", exact: true }).click()
  await expect(card(page, "Créer un repas")).toBeVisible()
  return whey
}

test("a meal is created with foods and a supplement, and its total follows", async ({
  page,
}) => {
  await openMyMeals(page)
  await card(page, "Créer un repas").click()
  await expect(page).toHaveURL("/me/meals?add")
  await page.getByLabel("Nom").fill("  Riz et whey ")
  await page.getByLabel("Notes").fill("Rapide")

  // One letter is not enough.
  await search(page).fill("r")
  await expect(results(page)).toHaveCount(0)
  await search(page).fill("riz blanc cuit")
  await expect(page.getByText("Table Ciqual 2025, Anses.")).toBeVisible()
  const rice = results(page)
    .filter({ hasText: /^Riz blanc, cuit/ })
    .first()
  const name = (await rice.locator("span").first().textContent())!
  await rice.click()

  // The next thing to type is the amount.
  const amount = page.getByLabel(`Quantité de ${name}`)
  await expect(amount).toBeFocused()
  await expect(amount).toHaveValue("100")
  await expect(search(page)).toHaveValue("")
  await page.keyboard.type("200")
  await expect(form(page)).toContainText("310 kcal")

  // A food is only once in a meal.
  await search(page).fill("riz blanc cuit")
  await expect(results(page).first()).toBeVisible()
  await expect(results(page).filter({ hasText: name })).toHaveCount(0)

  await button(page, "Ajouter un complément").click()
  await expect(results(page)).toHaveCount(0)
  await page.getByRole("button", { name: /^Whey native/ }).click()
  await expect(page.getByLabel("Quantité de Whey native")).toBeFocused()
  await expect(page.getByLabel("Quantité de Whey native")).toHaveValue("30")
  await expect(form(page)).toContainText("114 kcal, 24 g de protéines")
  // There is nothing else to add.
  await expect(button(page, "Ajouter un complément")).toBeHidden()
  await expect(form(page)).toContainText("424 kcal")

  await button(page, "Créer le repas").click()
  await expect(toast(page, "Repas créé")).toBeVisible()
  await expect(page).toHaveURL("/me/meals")
  await expect(card(page, "Riz et whey")).toContainText("424 kcal")
  await expect(
    page.getByRole("link", { name: "Repas 1", exact: true })
  ).toBeVisible()
  expect(await listMine(page)).toMatchObject([
    {
      name: "Riz et whey",
      description: "Rapide",
      foods: [{ quantity: 200, food: { name } }],
      supplements: [{ quantity: 30, supplement: { name: "Whey native" } }],
    },
  ])

  await button(page, "Voir").click()
  await expect(sheet(page, "Riz et whey")).toContainText("200 g d'aliments")
  await page.goBack()
  await expect(page).toHaveURL("/me/meals")
})

test("the meal of the specification brings 629 kcal, before and after it is saved", async ({
  page,
}) => {
  await openMyMeals(page)
  await card(page, "Créer un repas").click()
  await page.getByLabel("Nom").fill("Poulet, riz et haricots verts")
  for (const [typed, name, amount] of [
    ["riz blanc cuit sans sel", "Riz blanc, cuit, sans sel ajouté", "200"],
    [
      "poulet filet grillé bio",
      "Poulet, filet sans peau grillé/poêlé, bio",
      "150",
    ],
    ["haricots verts cuits", "Haricot vert, cuit", "350"],
  ]) {
    await search(page).fill(typed)
    await results(page)
      .filter({ has: page.getByText(name, { exact: true }) })
      .click()
    await page.getByLabel(`Quantité de ${name}`).fill(amount)
  }
  const isRight = async (place: Locator) => {
    for (const figure of ["629 kcal", "77 g", "60 g", "17 g", "4,7 g"]) {
      await expect(place).toContainText(figure)
    }
  }
  await isRight(form(page))
  await button(page, "Créer le repas").click()
  await isRight(card(page, "Poulet, riz et haricots verts"))
})

test("a meal can be made of supplements only", async ({ page }) => {
  await openMyProfile(page, { name: "Zinc" })
  await page.goto("/me/meals?add")
  await page.getByLabel("Nom").fill("Avant de dormir")
  await button(page, "Ajouter un complément").click()
  await page.getByRole("button", { name: /^Zinc/ }).click()
  await button(page, "Créer le repas").click()
  await expect(card(page, "Avant de dormir")).toContainText("Zinc")
  expect(await listMine(page)).toMatchObject([
    { foods: [], supplements: [{ quantity: 2, supplement: { name: "Zinc" } }] },
  ])
})

test("the search works with the keyboard", async ({ page }) => {
  await openMyMeals(page)
  await card(page, "Créer un repas").click()
  await search(page).focus()
  await page.keyboard.type("banane")
  await expect(results(page).nth(1)).toBeVisible()
  const second = (await results(page)
    .nth(1)
    .locator("span")
    .first()
    .textContent())!

  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ArrowDown")
  await expect(results(page).nth(1)).toHaveAttribute("data-highlighted", "")
  await page.keyboard.press("Enter")
  await expect(page.getByLabel(`Quantité de ${second}`)).toBeFocused()

  // Escape empties the search first, then closes the form.
  await search(page).fill("pomme")
  await expect(results(page).first()).toBeVisible()
  await search(page).press("Escape")
  await expect(search(page)).toHaveValue("")
  await expect(results(page)).toHaveCount(0)
  await expect(form(page)).toBeVisible()
  await search(page).press("Escape")
  await expect(question(page)).toBeVisible()
  await button(page, "Rester").click()
  await expect(form(page)).toBeVisible()

  // Enter alone sends nothing while a search is typed.
  await search(page).fill("pomme")
  await search(page).press("Enter")
  await expect(page.getByText("Il faut un nom.")).toBeHidden()
})

test("the search only answers what is typed", async ({ page }) => {
  await openMyMeals(page)
  await addFood(page, {})
  await card(page, "Créer un repas").click()
  await search(page).fill("zzkéfir")
  await expect(page.getByText("Aucun aliment pour « zzkéfir ».")).toBeVisible()

  // A slow phone: nothing says yet that there is no such food.
  let answer = () => {}
  const isReady = new Promise<void>((resolve) => (answer = resolve))
  await page.route(`${API}/foods?search=sky*`, async (route) => {
    await isReady
    await route.continue()
  })
  await search(page).fill("")
  const isAsked = page.waitForRequest(`${API}/foods?search=sky*`)
  await search(page).fill("sky")
  await isAsked
  await expect(page.getByText("Aucun aliment")).toHaveCount(0)
  await expect(results(page)).toHaveCount(0)
  answer()
  await expect(results(page).first()).toContainText("Skyr nature")
  await page.unroute(`${API}/foods?search=sky*`)

  // The arrows wait too: the answer would put another food under them.
  await page.route(`${API}/foods?search=skyx*`, () => undefined)
  await search(page).press("End")
  await page.keyboard.type("x")
  await page.keyboard.press("ArrowDown")
  await expect(results(page).first()).toContainText("Skyr nature")
  await page.keyboard.press("Enter")
  await expect(page.getByLabel("Quantité de Skyr nature")).toHaveCount(0)
  await expect(search(page)).toHaveValue("skyx")
})

test("the focus never leaves the form when a line goes away", async ({
  page,
}) => {
  const [zinc] = await openMyProfile(
    page,
    { name: "Zinc" },
    { name: "Magnésium" }
  )
  const { id } = await addFood(page, {})
  const meal = await addMeal(page, {
    name: "Shaker",
    foods: [{ food_id: id, quantity: 100 }],
    supplements: [{ supplement_id: zinc.id, quantity: 1 }],
  })
  await page.goto(`/me/meals?edit=${meal.id}`)
  // Once the other supplement is there to add.
  await expect(button(page, "Ajouter un complément")).toBeVisible()
  await button(page, "Retirer Zinc").press("Enter")
  await expect(button(page, "Ajouter un complément")).toBeFocused()
  await button(page, "Retirer Skyr nature").press("Enter")
  await expect(search(page)).toBeFocused()
})

test("what is deleted elsewhere leaves the meal being typed", async ({
  page,
}) => {
  await openMyMeals(page)
  const skyr = await addFood(page, {})
  const pancake = await addFood(page, { name: "Pancake" })
  const meal = await addMeal(page, {
    name: "Collation",
    foods: [skyr, pancake].map(({ id }) => ({ food_id: id, quantity: 100 })),
  })
  await page.goto(`/me/meals?edit=${meal.id}`)
  await expect(page.getByLabel("Quantité de Pancake")).toBeVisible()
  await page.getByLabel("Nom").fill("Collation du soir")

  // Refused by the API, which does not know it any more: the form shows what is left. Deleted at
  // the last moment, so that the page cannot read the foods again before.
  await page.route(
    `${API}/meals/${meal.id}`,
    async (route) => {
      await callApi(page, "DELETE", `/foods/${pancake.id}`)
      await route.fallback()
    },
    { times: 1 }
  )
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Un champ n'est pas valide.")).toBeVisible()
  await expect(page.getByLabel("Quantité de Pancake")).toHaveCount(0)
  await expect(page.getByLabel("Quantité de Skyr nature")).toHaveValue("100")
  await expect(page.getByLabel("Nom")).toHaveValue("Collation du soir")
  // Once the page has read everything again.
  await expect(button(page, "Enregistrer")).toBeEnabled()
  await page.getByLabel("Nom").press("Enter")
  await expect(card(page, "Collation du soir")).toContainText("62 kcal")

  // A copy does not need its model.
  await page.goto(`/me/meals?copy=${meal.id}`)
  await page.getByLabel("Nom").fill("Copie")
  await callApi(page, "DELETE", `/meals/${meal.id}`).catch(() => undefined)
  await comeBack(page)
  await expect(card(page, "Collation du soir")).toHaveCount(0)
  await expect(page.getByLabel("Nom")).toHaveValue("Copie")
  await button(page, "Créer le repas").click()
  await expect(card(page, "Copie")).toContainText("62 kcal")
})

test("what was just created elsewhere stays in the meal", async ({ page }) => {
  await openMyMeals(page)
  const skyr = await addFood(page, {})
  const meal = await addMeal(page, {
    name: "Goûter",
    foods: [{ food_id: skyr.id, quantity: 100 }],
  })
  await comeBack(page)
  // The form now knows the foods of the member.
  await card(page, "Goûter").click()
  await link(page, "Modifier").click()
  await expect(page.getByLabel("Quantité de Skyr nature")).toBeVisible()
  await waitForOpening(page)
  await page.keyboard.press("Escape")
  await expect(page).toHaveURL("/me/meals")

  const granola = await addFood(page, { name: "Granola" })
  await callApi(page, "PATCH", `/meals/${meal.id}`, {
    foods: [skyr, granola].map(({ id }) => ({ food_id: id, quantity: 50 })),
  })
  await comeBack(page)
  await expect(card(page, "Goûter")).toContainText("granola")
  await card(page, "Goûter").click()
  const foods = page.waitForResponse(`${API}/users/me/foods`)
  await link(page, "Modifier").click()
  await foods
  await expect(page.getByLabel("Quantité de Granola")).toHaveValue("50")
  await page.getByLabel("Nom").fill("Quatre heures")
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  const [{ foods: saved }] = await listMine(page)
  expect(saved).toHaveLength(2)
})

test("nothing opens above a meal that is being saved", async ({ page }) => {
  await openMyMeals(page)
  const { id } = await addFood(page, {})
  const meal = await addMeal(page, {
    name: "Goûter",
    foods: [{ food_id: id, quantity: 100 }],
  })
  await page.goto(`/me/meals?copy=${meal.id}`)
  await page.getByLabel("Nom").fill("Copie")
  await search(page).fill("zzkéfir")
  const create = results(page).filter({ hasText: "Créer « zzkéfir »" })
  await expect(create).toBeVisible()

  const answer = await holdAnswer(page, "POST", /\/meals$/)
  await page.getByLabel("Nom").press("Enter")
  await search(page).click()
  await create.click()
  await expect(form(page)).toBeVisible()
  answer()
  await expect(toast(page, "Repas créé")).toBeVisible()
  await expect(form(page)).toBeHidden()
  expect(await listMine(page)).toHaveLength(2)
})

test("a food that nothing has is created without losing the meal", async ({
  page,
}) => {
  await openMyMeals(page)
  await card(page, "Créer un repas").click()
  await page.getByLabel("Nom").fill("Goûter")
  await search(page).fill("zzkéfir")
  await expect(page.getByText("Aucun aliment pour « zzkéfir ».")).toBeVisible()
  await results(page).filter({ hasText: "Créer « zzkéfir »" }).click()

  await expect(page.getByLabel("Nom")).toHaveValue("Zzkéfir")
  await expect(page.getByLabel("Calories")).toBeFocused()
  // Nothing was typed yet: leaving asks nothing, and only leaves this step.
  await page.keyboard.press("Escape")
  await expect(page.getByLabel("Nom")).toHaveValue("Goûter")
  await expect(search(page)).toBeFocused()
  await expect(search(page)).toHaveValue("zzkéfir")

  await results(page).filter({ hasText: "Créer « zzkéfir »" }).click()
  await page.getByRole("radio", { name: "100 ml" }).click()
  await page.getByLabel("Calories").fill("51")
  await button(page, "Ajouter au repas").click()
  await expect(
    page.getByText("Il faut les calories, les glucides")
  ).toBeVisible()
  await button(page, "Retour au repas").click()
  await expect(question(page)).toBeVisible()
  await button(page, "Rester").click()

  await page.getByLabel("Glucides").fill("4,5")
  await page.getByLabel("Protéines").fill("3,3")
  await page.getByLabel("Lipides").fill("2")
  await button(page, "Ajouter au repas").click()

  await expect(page.getByLabel("Nom")).toHaveValue("Goûter")
  await expect(page.getByLabel("Quantité de Zzkéfir")).toHaveValue("100")
  await expect(page.getByLabel("Quantité de Zzkéfir")).toBeFocused()
  await expect(form(page)).toContainText("51 kcal pour 100 ml")
  await button(page, "Créer le repas").click()
  await expect(card(page, "Goûter")).toContainText("51 kcal")
  // The label says nothing about fibre.
  await expect(card(page, "Goûter")).toContainText("≥ 0 g")
  // The site ships this sign: its security policy lets it load.
  await expect(async () => {
    expect(await textsInSystemFonts(page)).toEqual([])
  }).toPass({ timeout: 5_000 })

  // It is found by its name from now on.
  await card(page, "Créer un repas").click()
  await search(page).fill("zzkef")
  await expect(results(page).first()).toContainText("ZzkéfirPerso")
})

test("each mistake is written at its place, and what was typed stays", async ({
  page,
}) => {
  await openMyMeals(page)
  await card(page, "Créer un repas").click()
  await button(page, "Créer le repas").click()
  await expect(page.getByText("Il faut un nom.")).toBeVisible()
  const empty = page.getByText("Ajoute au moins un aliment ou un complément.")
  await expect(empty).toBeVisible()

  await search(page).fill("banane")
  await results(page).first().click()
  await expect(empty).toBeHidden()
  await page.keyboard.type("0")
  const wrong = page.getByText("Vérifie les quantités : plus de 0")
  await expect(wrong).toBeVisible()
  await page.getByLabel("Nom").fill("Banane")
  await button(page, "Créer le repas").click()
  await expect(form(page)).toBeVisible()
  expect(await listMine(page)).toEqual([])

  // Nothing answers: the form says it and keeps everything.
  await page.getByLabel(/^Quantité de/).fill("120,5")
  await expect(wrong).toBeHidden()
  await page.route(`${API}/meals`, (route) => route.abort())
  await button(page, "Créer le repas").click()
  await expect(toast(page, "Impossible de joindre le serveur.")).toBeVisible()
  await expect(page.getByLabel(/^Quantité de/)).toHaveValue("120,5")
  await page.unroute(`${API}/meals`)
  // The message is above the button for a moment.
  await page.getByLabel("Nom").press("Enter")
  await expect(toast(page, "Repas créé")).toBeVisible()
  expect(await listMine(page)).toMatchObject([{ foods: [{ quantity: 120.5 }] }])
})

test("a food is counted in pieces", async ({ page }) => {
  await openMyMeals(page)
  await card(page, "Créer un repas").click()
  await page.getByLabel("Nom").fill("Œufs et biscuits")
  await search(page).fill("oeuf dur")
  await results(page).filter({ hasText: "Œuf dur" }).first().click()

  // Three, then pieces: what an egg weighs is already there.
  await page.keyboard.type("3")
  const unit = page.getByLabel("Unité de Œuf dur")
  const weight = page.getByLabel("1 pièce pèse (Œuf dur)")
  await expect(unit).toHaveValue("weight")
  await expect(weight).toHaveCount(0)
  await unit.selectOption("pièces")
  await expect(page.getByLabel("Quantité de Œuf dur")).toHaveValue("3")
  await expect(weight).toHaveValue("50")
  await expect(form(page)).toContainText("soit 150 g en tout")
  await expect(form(page)).toContainText("201 kcal")

  // Larger ones. In grams, then in pieces again, nothing is lost.
  await weight.fill("60")
  await expect(form(page)).toContainText("soit 180 g en tout")
  await unit.selectOption("g")
  await expect(page.getByLabel("Quantité de Œuf dur")).toHaveValue("180")
  await unit.selectOption("pièces")
  await expect(page.getByLabel("Quantité de Œuf dur")).toHaveValue("3")

  // There and back without typing, 140 g stay 140 g, which is no whole number of eggs.
  await unit.selectOption("g")
  await page.getByLabel("Quantité de Œuf dur").fill("140")
  await unit.selectOption("pièces")
  await unit.selectOption("g")
  await expect(page.getByLabel("Quantité de Œuf dur")).toHaveValue("140")
  await page.getByLabel("Quantité de Œuf dur").fill("3")
  await unit.selectOption("pièces")
  await expect(form(page)).toContainText("soit 180 g en tout")

  // Nobody knows what this one weighs: the form asks for it.
  await addFood(page, { name: "Biscuit maison" })
  await search(page).fill("biscuit maison")
  await results(page).first().click()
  await page.getByLabel("Unité de Biscuit maison").selectOption("pièces")
  await expect(page.getByLabel("Quantité de Biscuit maison")).toHaveValue("1")
  const biscuit = page.getByLabel("1 pièce pèse (Biscuit maison)")
  await expect(biscuit).toHaveValue("")
  await expect(form(page)).toContainText("À lire sur l'emballage")
  await button(page, "Créer le repas").click()
  await expect(page.getByText("Vérifie les quantités")).toBeVisible()
  await expect(biscuit).toBeFocused()
  await biscuit.fill("12,5")
  await expect(page.getByText("Vérifie les quantités")).toBeHidden()
  await button(page, "Créer le repas").click()
  await expect(toast(page, "Repas créé")).toBeVisible()
  expect(await listMine(page)).toMatchObject([
    {
      foods: [
        { food: { name: "Œuf dur" }, quantity: 180, pieces: 3 },
        { food: { name: "Biscuit maison" }, quantity: 12.5, pieces: 1 },
      ],
    },
  ])

  // The meal says both, and its form finds them again.
  await card(page, "Œufs et biscuits").click()
  const egg = sheet(page, "Œufs et biscuits")
    .getByRole("row")
    .filter({ hasText: "Œuf dur" })
  await expect(egg).toContainText("3 pièces")
  await expect(egg).toContainText("180 g")
  await link(page, "Modifier").click()
  await expect(page.getByLabel("Quantité de Œuf dur")).toHaveValue("3")
  await expect(weight).toHaveValue("60")
  // Nothing was changed: it closes without a question.
  await button(page, "Annuler").click()
  await expect(form(page)).toBeHidden()
})

test("a food of mine says what a piece weighs", async ({ page }) => {
  await openMyMeals(page)
  await addFood(page, { name: "Pancake" })
  await page.goto("/me/meals?foods")
  await button(page, "Modifier Pancake").click()
  const weight = page.getByLabel("Poids d'une pièce")
  await expect(weight).toHaveValue("")
  await weight.fill("0")
  await button(page, "Enregistrer").click()
  await expect(page.getByText("Vérifie les poids : plus de 0")).toBeVisible()
  await weight.fill("42,5")
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  const mine = () => callApi<Food[]>(page, "GET", "/users/me/foods")
  expect(await mine()).toMatchObject([{ piece_weight: 42.5 }])

  // It can be left empty again.
  await button(page, "Modifier Pancake").click()
  await expect(weight).toHaveValue("42,5")
  await weight.fill("")
  await button(page, "Enregistrer").click()
  await expect.poll(mine).toMatchObject([{ piece_weight: null }])
})

test("a meal is edited, copied, then deleted after a question", async ({
  page,
}) => {
  await openMyMeals(page)
  const rice = await findFood(page, "riz blanc cuit")
  const chicken = await findFood(page, "poulet filet")
  const meal = await addMeal(page, {
    name: "Poulet et riz",
    foods: [
      { food_id: rice.id, quantity: 200 },
      { food_id: chicken.id, quantity: 150 },
    ],
  })
  await addDay(page, {
    name: "Journée ON",
    meals: [{ time: "12:30", meal_id: meal.id }],
  })
  await page.reload()

  await card(page, "Poulet et riz").click()
  await link(page, "Modifier").click()
  await expect(form(page)).toBeVisible()
  await button(page, `Retirer ${rice.name}`).click()
  await expect(button(page, `Retirer ${chicken.name}`)).toBeFocused()
  await page.getByLabel("Nom").fill("Poulet seul")
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  // Back on the sheet, which already shows them.
  await expect(sheet(page, "Poulet seul")).toContainText("150 g d'aliments")

  await link(page, "Dupliquer").click()
  await expect(form(page)).toBeVisible()
  await expect(page.getByLabel("Nom")).toHaveValue("Poulet seul (copie)")
  await button(page, "Créer le repas").click()
  await expect(page).toHaveURL("/me/meals")
  await expect(card(page, "Poulet seul (copie)")).toBeVisible()
  await expect(form(page)).toBeHidden()
  expect(await listMine(page)).toHaveLength(2)

  await card(page, "Poulet seul").first().click()
  await sheet(page, "Poulet seul")
    .getByRole("button", { name: "Supprimer" })
    .click()
  await expect(question(page)).toContainText(
    "Ce repas est dans 1 journée : Journée ON. Il en sera retiré."
  )
  await question(page).getByRole("button", { name: "Annuler" }).click()
  expect(await listMine(page)).toHaveLength(2)

  // The sheet comes back.
  await sheet(page, "Poulet seul")
    .getByRole("button", { name: "Supprimer" })
    .click()
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(toast(page, "Repas supprimé")).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Repas 1", exact: true })
  ).toBeVisible()
  expect(await listMine(page)).toMatchObject([{ name: "Poulet seul (copie)" }])
})

test("deleting a meal waits until its days are known", async ({ page }) => {
  await openMyMeals(page)
  const { id } = await addFood(page, {})
  const meal = await addMeal(page, {
    name: "Skyr",
    foods: [{ food_id: id, quantity: 100 }],
  })
  await addDay(page, {
    name: "Journée ON",
    meals: [{ time: "12:30", meal_id: meal.id }],
  })
  await page.route(`${API}/users/me/diet-days`, (route) => route.abort())
  await page.reload()

  // Not « dans aucune journée »: nobody knows.
  await card(page, "Skyr").click()
  await sheet(page, "Skyr").getByRole("button", { name: "Supprimer" }).click()
  await expect(toast(page, "Impossible de joindre le serveur.")).toBeVisible()
  await expect(question(page)).toBeHidden()

  await page.unroute(`${API}/users/me/diet-days`)
  await sheet(page, "Skyr").getByRole("button", { name: "Supprimer" }).click()
  await expect(question(page)).toContainText("Ce repas est dans 1 journée")
})

test("leaving a meal that was typed asks first, with Back too", async ({
  page,
}) => {
  await openMyMeals(page)
  await card(page, "Créer un repas").click()
  await search(page).fill("banane")
  await results(page).first().click()
  await page.goBack()
  await expect(question(page)).toBeVisible()
  await button(page, "Rester").click()
  await expect(page.getByLabel(/^Quantité de/)).toHaveValue("100")
  // Once more, from the form of a food: the question is about the meal behind it.
  await search(page).fill("rien de tel")
  await results(page).filter({ hasText: "Créer « rien de tel »" }).click()
  await page.goBack()
  await expect(question(page)).toBeVisible()
  await button(page, "Quitter").click()
  await expect(page).toHaveURL("/me/meals")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  expect(await listMine(page)).toEqual([])
})

test("correcting a food corrects its meals, and deleting it says which", async ({
  page,
}) => {
  await openMyMeals(page)
  await expect(page.getByRole("link", { name: "Mes aliments" })).toHaveCount(0)
  const skyr = await addFood(page, {})
  await addFood(page, { name: "Pancake" })
  await addMeal(page, {
    name: "Collation",
    foods: [{ food_id: skyr.id, quantity: 200 }],
  })
  await page.reload()
  await expect(card(page, "Collation")).toContainText("124 kcal")

  await page.getByRole("link", { name: "Mes aliments" }).click()
  await expect(page).toHaveURL("/me/meals?foods")
  await button(page, "Modifier Skyr nature").click()
  // A meal uses it: its unit cannot change.
  await expect(page.getByRole("radio", { name: "100 ml" })).toBeDisabled()
  await page.getByLabel("Calories").fill("70")
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  await expect(page.getByRole("cell", { name: "70 kcal" })).toBeVisible()
  await expect(button(page, "Modifier Skyr nature")).toBeFocused()

  await button(page, "Créer un aliment").click()
  await page.getByLabel("Nom").fill("Sauce")
  await button(page, "Annuler").click()
  await button(page, "Quitter").click()
  await expect(button(page, "Créer un aliment")).toBeFocused()

  await button(page, "Supprimer Pancake").click()
  await expect(question(page)).toContainText("Aucun repas ne l'utilise.")
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(page.getByRole("rowheader", { name: "Pancake" })).toHaveCount(0)
  // Its button has gone with it.
  await expect(button(page, "Créer un aliment")).toBeFocused()

  await button(page, "Supprimer Skyr nature").click()
  await expect(question(page)).toContainText(
    "Cet aliment est dans 1 repas : Collation."
  )
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(page.getByText("Aucun pour l'instant.")).toBeVisible()
  expect(await callApi<Food[]>(page, "GET", "/users/me/foods")).toEqual([])

  await page.goBack()
  await expect(card(page, "Collation")).toContainText("Plus rien dedans")
})

test("the catalogue is in the language of the page", async ({ page }) => {
  await openMyMeals(page)
  await page.evaluate(() => localStorage.setItem("wdawt-language", "en"))
  await page.reload()
  await card(page, "Create a meal").click()
  await search(page).fill("banana")
  await expect(results(page).first()).toContainText(/banana/i)
  await results(page).first().click()
  await page.keyboard.type("1.5")
  await page.getByLabel("Name").fill("Snack")
  await button(page, "Create the meal").click()
  await expect(toast(page, "Meal created")).toBeVisible()
  expect(await listMine(page)).toMatchObject([{ foods: [{ quantity: 1.5 }] }])
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test("the form takes the whole screen and stays usable", async ({ page }) => {
    await openMyMeals(page)
    await card(page, "Créer un repas").tap()
    await waitForOpening(page)
    const { width, height } = page.viewportSize()!
    expect(await form(page).boundingBox()).toEqual({
      x: 0,
      y: 0,
      width,
      height,
    })

    await page.getByLabel("Nom").fill("Goûter")
    await search(page).fill("banane")
    await results(page).first().tap()
    await expect(page.getByLabel(/^Quantité de/)).toBeFocused()
    await button(page, "Créer le repas").tap()
    await expect(card(page, "Goûter")).toBeVisible()
    // Nothing goes past the edge of the screen.
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth)
    ).toBe(width)
    await page.getByRole("link", { name: "Mes aliments" }).tap()
    await expect(page.getByText("Aucun pour l'instant.")).toBeVisible()
  })
})

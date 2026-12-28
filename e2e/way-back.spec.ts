import { expect, test, type Page } from "@playwright/test"

import {
  callApi,
  logIn,
  logOut,
  members,
  menu,
  signUp,
  visitProfile,
  waitForOpening,
} from "./helpers.ts"
import {
  addDay,
  addMeal,
  button,
  card,
  findFood,
  form,
  link,
  question,
  tab,
  toast,
} from "./my-page.ts"

test.use({ locale: "fr-FR" })

/** The arrow above the title, which names the page it leads to. */
const wayBack = (page: Page, name = "") =>
  page.getByRole("main").getByRole("link", { name: `Retour : ${name}` })

/** A new member with a day of one meal, on the home page. */
async function openHome(page: Page) {
  await page.goto("/register")
  const { name, email } = await signUp(page)
  const food = await findFood(page, "riz")
  const meal = await addMeal(page, {
    name: "Bol de riz",
    foods: [{ food_id: food.id, quantity: 100 }],
  })
  const day = await addDay(page, {
    name: "Jour simple",
    kind: "diet",
    meals: [{ meal_id: meal.id, time: "12:00" }],
  })
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  return { name, email, meal, day }
}

/** On the home page, where the days of the others may hold a meal of the same name. */
const mealOfDay = (page: Page) =>
  page.locator("main a[href^='/me/meals?meal=']")

const openFromMenu = async (page: Page, name: string) => {
  await menu(page).click()
  await page.getByRole("menuitem", { name }).first().click()
}

test("the arrow leads to the page one comes from, whatever was opened there", async ({
  page,
}) => {
  const { id, name } = await visitProfile(page, { name: "Zinc" })
  // A shared link: nothing comes before it on the site.
  await expect(wayBack(page, "Accueil")).toBeVisible()

  await tab(page, "Repas").click()
  await tab(page, "Compléments").click()
  await card(page, "Zinc").click()
  await button(page, "Fermer").click()
  await expect(wayBack(page, "Accueil")).toBeVisible()

  await page
    .getByRole("banner")
    .getByRole("link", { name: "Se connecter" })
    .click()
  await expect(page).toHaveURL("/login")
  await wayBack(page, name).click()

  await expect(page).toHaveURL(`/users/${id}`)
  await wayBack(page, "Accueil").click()
  await expect(members(page)).toBeVisible()
  await expect(wayBack(page)).toBeHidden()
})

test("the arrow and the Back button agree, after a reload too", async ({
  page,
}) => {
  await openHome(page)
  await openFromMenu(page, "Modifier mon profil")
  await openFromMenu(page, "Idées et bugs")
  await page.reload()

  await wayBack(page, "Modifier mon profil").click()
  await expect(page).toHaveURL("/settings")
  await page.goForward()
  await expect(page).toHaveURL("/feedback")
  await expect(wayBack(page, "Modifier mon profil")).toBeVisible()
  await page.goBack()
  await wayBack(page, "Accueil").click()

  await expect(page).toHaveURL("/")
  // It was a step back: the settings are still ahead.
  await page.goForward()
  await expect(page).toHaveURL("/settings")
})

test("going again to a page forgets the ones that came after it", async ({
  page,
}) => {
  await openHome(page)
  await openFromMenu(page, "Mon profil")
  await openFromMenu(page, "Modifier mon profil")
  await openFromMenu(page, "Mon profil")

  await expect(wayBack(page, "Accueil")).toBeVisible()
})

test("a page opened by its address leads to the one above it", async ({
  page,
}) => {
  await openHome(page)
  await page.goto("/settings")

  await wayBack(page, "Mon profil").click()

  await expect(page).toHaveURL("/me")
  await wayBack(page, "Accueil").click()
  await expect(page).toHaveURL("/")
})

test("the page is found again as it was", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 })
  const { meal } = await openHome(page)
  await addDay(page, {
    name: "Jour chargé",
    kind: "diet",
    meals: [{ meal_id: meal.id, time: "20:00" }],
  })
  await page.reload()
  await page.getByRole("radio", { name: "Jour chargé" }).click()
  await expect(page.getByText("20:00")).toBeVisible()
  const member = page
    .getByRole("main")
    .getByRole("link", { name: /^Test / })
    .last()
  // What arrives later above it would move it.
  await page.waitForLoadState("networkidle")
  await member.scrollIntoViewIfNeeded()
  const before = await member.boundingBox()

  await member.click()
  await wayBack(page, "Accueil").click()

  await expect(page.getByRole("radio", { name: "Jour chargé" })).toBeChecked()
  await expect.poll(async () => (await member.boundingBox())?.y).toBe(before!.y)
})

test("the ideas keep their filter and their order", async ({ page }) => {
  await openHome(page)
  await openFromMenu(page, "Idées et bugs")
  await page.getByRole("radio", { name: "À moi" }).click()
  await page.getByRole("combobox").selectOption("Les plus récents")
  await openFromMenu(page, "Modifier mon profil")

  await wayBack(page, "Idées et bugs").click()

  await expect(page.getByRole("radio", { name: "À moi" })).toBeChecked()
  await expect(page.getByRole("combobox")).toHaveValue("date")
})

test("logging out forgets the pages of the member", async ({ page }) => {
  const { email } = await openHome(page)
  await openFromMenu(page, "Mon profil")

  await logOut(page)

  await expect(wayBack(page)).toBeHidden()
  await logIn(page, email)
  await expect(menu(page)).toBeVisible()
})

test("closing what the home page opened goes back to it", async ({ page }) => {
  await openHome(page)
  await mealOfDay(page).click()
  await expect(page.getByRole("dialog", { name: "Bol de riz" })).toBeVisible()
  await expect(page).toHaveURL(/\/me\/meals\?meal=/)
  await button(page, "Fermer").click()
  await expect(page).toHaveURL("/")

  // From the form of what it opened, the cross goes back to it too, in one click.
  await mealOfDay(page).click()
  await link(page, "Modifier").click()
  await expect(form(page).or(page.getByLabel("Nom"))).toBeVisible()
  await button(page, "Fermer").click()
  await expect(page).toHaveURL("/")
  await expect(page.getByRole("dialog")).toBeHidden()
})

test("what was saved or deleted from the home page stays on the profile", async ({
  page,
}) => {
  await openHome(page)
  await mealOfDay(page).click()

  await link(page, "Modifier").click()
  await page.getByLabel("Nom").fill("Bol complet")
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  // The sheet comes back with its new name.
  await expect(page.getByRole("dialog", { name: "Bol complet" })).toBeVisible()

  await button(page, "Supprimer").click()
  // The question takes the place of the sheet.
  await expect(page.getByRole("dialog")).toBeHidden()
  await question(page).getByRole("button", { name: "Annuler" }).click()
  await expect(page.getByRole("dialog", { name: "Bol complet" })).toBeVisible()
  await button(page, "Supprimer").click()
  await question(page).getByRole("button", { name: "Supprimer" }).click()

  await expect(question(page)).toBeHidden()
  await expect(page).toHaveURL("/me/meals")
  await expect(page.getByRole("dialog")).toBeHidden()
  await wayBack(page, "Accueil").click()
  await expect(page).toHaveURL("/")
})

test("windows above one another: the arrow goes back one, the cross closes them all", async ({
  page,
}) => {
  await openHome(page)
  await page.goto("/me/days")
  const day = page.getByRole("dialog", { name: "Jour simple" })
  const meal = page.getByRole("dialog", { name: "Bol de riz" })

  await card(page, "Jour simple").click()
  await day.getByRole("link", { name: "Bol de riz" }).click()
  await meal.getByRole("button", { name: "Revenir à Jour simple" }).click()
  await expect(meal).toBeHidden()
  await expect(day).toBeVisible()

  await day.getByRole("link", { name: "Bol de riz" }).click()
  await meal.getByRole("button", { name: "Fermer" }).click()
  await expect(meal).toBeHidden()
  await expect(day).toBeHidden()
  await expect(page).toHaveURL("/me/days")

  // « Annuler » goes back to the sheet of what the form edits.
  await card(page, "Jour simple").click()
  await link(page, "Modifier").click()
  await button(page, "Annuler").click()
  await expect(day).toBeVisible()
  await expect(link(page, "Modifier")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(day).toBeHidden()

  // Everything was closed: the way back does not go through them.
  await page.goBack()
  await expect(page).not.toHaveURL(/\/me/)
})

test("the cross closes what a window opened on another page too", async ({
  page,
}) => {
  const { day } = await openHome(page)
  await openFromMenu(page, "Mon profil")
  await tab(page, "Journées").click()
  const ofDay = page.getByRole("dialog", { name: "Jour simple" })
  const ofMeal = page.getByRole("dialog", { name: "Bol de riz" })
  const openForm = async () => {
    await ofDay.getByRole("link", { name: "Bol de riz" }).click()
    await ofMeal.getByRole("link", { name: "Modifier" }).click()
    await expect(page.getByLabel("Nom")).toBeVisible()
    await expect(page).toHaveURL(/\/me\/meals\?edit=/)
  }

  await card(page, "Jour simple").click()
  await openForm()
  await button(page, "Fermer").click()
  await expect(page).toHaveURL("/me/days")
  await expect(page.getByRole("dialog")).toBeHidden()

  // The same when a link opened the day at once.
  await page.goto(`/me/days?day=${day.id}`)
  await openForm()
  await page.keyboard.press("Escape")
  await expect(page).toHaveURL("/me/days")
  await expect(page.getByRole("dialog")).toBeHidden()
  await expect(card(page, "Jour simple")).toBeVisible()
})

test("a window that has nothing to show leaves its page", async ({ page }) => {
  const { meal } = await openHome(page)
  const other = await addMeal(page, {
    name: "Collation",
    foods: [{ food_id: (await findFood(page, "banane")).id, quantity: 100 }],
  })
  // It is deleted in another tab, while the home page still shows it.
  await callApi(page, "DELETE", `/meals/${meal.id}`)
  await mealOfDay(page).click()
  await expect(page).toHaveURL("/me/meals")
  await card(page, "Collation").click()
  await expect(page).toHaveURL(`/me/meals?meal=${other.id}`)

  // Someone was faster: the sheet goes away, and so does its address.
  await callApi(page, "DELETE", `/meals/${other.id}`)
  await button(page, "Supprimer").click()
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(question(page)).toBeHidden()
  await expect(page).toHaveURL("/me/meals")

  // A day needs something to put in it: its form does not open.
  await page.goto("/")
  await openFromMenu(page, "Créer une journée")
  await expect(page.getByText("Crée d'abord un repas")).toBeVisible()
  await expect(page).toHaveURL("/me/days")
  await openFromMenu(page, "Modifier mon profil")
  await expect(wayBack(page, "Mon profil")).toBeVisible()
})

test("the arrow goes back one page at a time, however far it is", async ({
  page,
}) => {
  await openHome(page)
  await openFromMenu(page, "Mon profil")
  await openFromMenu(page, "Modifier mon profil")
  await wayBack(page, "Mon profil").dblclick()
  await expect(page).toHaveURL("/me")
  // Its own tab changes nothing.
  await tab(page, "Compléments").click()
  await expect(wayBack(page, "Accueil")).toBeVisible()

  // The browser does not remember as many pages.
  for (let time = 0; time < 30; time++) {
    await tab(page, "Repas").click()
    await tab(page, "Séances").click()
  }
  await expect(page).toHaveURL("/me/workouts")
  await wayBack(page, "Accueil").click()
  await expect(page).toHaveURL("/")
})

test("the arrow does not change its name while its page goes away", async ({
  page,
}) => {
  await openHome(page)
  await openFromMenu(page, "Mon profil")
  await expect(wayBack(page, "Accueil")).toBeVisible()
  await page.evaluate(() => {
    const seen = new Set<string>()
    Object.assign(window, { seen })
    new MutationObserver(() => {
      const title = document.querySelector("h1")?.textContent
      const arrow = document.querySelector("[data-slot=back-link]")
      if (arrow) seen.add(`${title} < ${arrow.textContent}`)
    }).observe(document, {
      subtree: true,
      childList: true,
      characterData: true,
    })
  })
  await openFromMenu(page, "Modifier mon profil")
  await expect(wayBack(page, "Mon profil")).toBeVisible()
  const seen = await page.evaluate(() => [
    ...(window as unknown as { seen: Set<string> }).seen,
  ])
  expect(seen).toContain("Modifier mon profil < Mon profil")
  expect(seen.filter((one) => !one.startsWith("Modifier"))).not.toContainEqual(
    expect.stringContaining("< Mon profil")
  )
})

test("a page without a page before keeps its arrow on its own tab", async ({
  page,
}) => {
  await openHome(page)
  await page.goto("/settings")
  await wayBack(page, "Mon profil").click()
  await expect(wayBack(page, "Accueil")).toBeVisible()
  await tab(page, "Compléments").click()
  await expect(wayBack(page, "Accueil")).toBeVisible()
})

test("a second press on the arrow of a sheet does not close the one under it", async ({
  page,
}) => {
  await openHome(page)
  await page.goto("/me/days")
  await card(page, "Jour simple").click()
  const ofDay = page.getByRole("dialog", { name: "Jour simple" })
  await ofDay.getByRole("link", { name: "Bol de riz" }).click()
  await waitForOpening(page)
  await button(page, "Revenir à Jour simple").dblclick()
  await expect(page.getByRole("dialog", { name: "Bol de riz" })).toBeHidden()
  await expect(page).toHaveURL(/\/me\/days\?day=/)
  await expect(ofDay).toBeVisible()
})

test("a shared link opens a window that closes on its page", async ({
  page,
  context,
}) => {
  const { day, meal } = await openHome(page)
  const { id } = await callApi<{ id: string }>(page, "GET", "/users/me")
  const friend = await context.browser()!.newContext()
  const visitor = await friend.newPage()
  await visitor.goto(`/users/${id}/days?day=${day.id}&meal=${meal.id}`)
  const sheets = visitor.getByRole("dialog")

  await sheets.getByRole("button", { name: "Revenir à Jour simple" }).click()
  await expect(
    visitor.getByRole("dialog", { name: "Jour simple" })
  ).toBeVisible()
  await sheets.getByRole("button", { name: "Fermer" }).last().click()

  await expect(sheets).toBeHidden()
  await expect(visitor).toHaveURL(`/users/${id}/days`)
  await friend.close()
})

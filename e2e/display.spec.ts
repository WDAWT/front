import { expect, test } from "@playwright/test"

import { logOut } from "./helpers.ts"
import { addDay, addFood, addMeal, openMyProfile } from "./my-page.ts"

test.use({ locale: "fr-FR" })

const LIGHT = "rgb(243, 246, 245)"
const DARK = "rgb(10, 11, 11)"

test("changing the language changes everything at once, and is remembered", async ({
  page,
}) => {
  // The latest days are only on the page once someone has shared one.
  await openMyProfile(page)
  const food = await addFood(page, {})
  const meal = await addMeal(page, {
    name: "Skyr",
    foods: [{ food_id: food.id, quantity: 100 }],
  })
  await addDay(page, {
    name: "Journée ON",
    meals: [{ time: "08:00", meal_id: meal.id }],
  })
  await logOut(page)

  await page.goto("/")
  await expect(page.locator("html")).toHaveAttribute("lang", "fr")
  await expect(page.getByRole("main")).toContainText("Membres")

  await page.getByRole("button", { name: "Changer de langue" }).click()

  for (const visit of ["now", "after a reload"]) {
    await test.step(visit, async () => {
      await expect(page.locator("html")).toHaveAttribute("lang", "en")
      await expect(page.locator("body")).toMatchAriaSnapshot(`
        - banner:
          - navigation:
            - link "Log in"
            - link "Sign up"
          - link "Home"
          - button "Change language": EN
          - button "Switch to dark mode"
        - main:
          - heading "Latest days" [level=1]
          - paragraph: What members eat, and the supplements they take with it.
          - list
          - heading /Members/ [level=2]
      `)
    })
    await page.reload()
  }
})

test("a dark page is dark from the first paint", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator("body")).toHaveCSS("background-color", LIGHT)

  await page.getByRole("button", { name: "Passer en mode sombre" }).click()
  await expect(page.locator("body")).toHaveCSS("background-color", DARK)

  // The first paint comes before the code of the site: without it, only that paint is left.
  await page.route("**/assets/*.js", (route) => route.abort())
  await page.reload()
  await expect(page.getByRole("banner")).toBeHidden()
  await expect(page.locator("body")).toHaveCSS("background-color", DARK)
})

test("the theme follows the system until someone chooses one, in every tab", async ({
  context,
  page,
}) => {
  await page.goto("/")
  await expect(page.locator("body")).toHaveCSS("background-color", LIGHT)
  await page.emulateMedia({ colorScheme: "dark" })
  await expect(page.locator("body")).toHaveCSS("background-color", DARK)
  await expect(
    page.getByRole("button", { name: "Passer en mode clair" })
  ).toBeVisible()

  const otherTab = await context.newPage()
  await otherTab.emulateMedia({ colorScheme: "dark" })
  await otherTab.goto("/")
  await otherTab.getByRole("button", { name: "Passer en mode clair" }).click()

  await expect(page.locator("body")).toHaveCSS("background-color", LIGHT)
  await page.reload()
  await expect(page.locator("body")).toHaveCSS("background-color", LIGHT)
})

test("the bar fits on the smallest phones, in both languages", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto("/")

  for (const language of ["fr", "en"]) {
    await expect(page.locator("html")).toHaveAttribute("lang", language)
    const width = await page.evaluate(
      () => document.documentElement.scrollWidth
    )
    expect(width).toBe(320)
    await page.getByRole("button", { name: /langu/ }).click()
  }
})

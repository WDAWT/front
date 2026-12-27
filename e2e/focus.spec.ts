import { expect, test, type Locator, type Page } from "@playwright/test"

import { callApi, dayInParis } from "./helpers.ts"
import {
  addDay,
  addFood,
  addMeal,
  addWorkout,
  button,
  link,
  openMyProfile,
} from "./my-page.ts"

test.use({ locale: "fr-FR" })

/** A new member with one thing of each kind. Gives the page where each one opens. */
async function addEverything(page: Page): Promise<Record<string, string>> {
  const [supplement] = await openMyProfile(page, { name: "Zinc" })
  const { id: food_id } = await addFood(page, {})
  const meal = await addMeal(page, {
    name: "Collation",
    foods: [{ food_id, quantity: 100 }],
  })
  const sets = [{ weight_kg: 12, reps: 10, rest_seconds: 90 }]
  const workout = await addWorkout(page, {
    name: "Bras",
    tasks: [{ method: "classic", exercises: [{ name: "Curl", sets }] }],
  })
  const day = await addDay(page, {
    name: "Journée ON",
    kind: "diet",
    meals: [{ time: "08:00", meal_id: meal.id }],
  })
  const entry = await callApi<{ id: string }>(page, "POST", "/health-entries", {
    period: "day",
    starts_on: dayInParis(),
    fatigue_level: 4,
  })
  const post = await callApi<{ id: string }>(page, "POST", "/feedback", {
    category: "idea",
    title: `Une idée ${crypto.randomUUID()}`,
    description: "Un texte.",
  })
  return {
    supplement: `/me?supplement=${supplement.id}`,
    meal: `/me/meals?meal=${meal.id}`,
    workout: `/me/workouts?workout=${workout.id}`,
    day: `/me/days?day=${day.id}`,
    "health entry": `/me/health?entry=${entry.id}`,
    post: `/feedback?post=${post.id}`,
  }
}

/** The sheets that come back when nothing is deleted. */
const COMES_BACK = new Set(["health entry", "post"])

/** The other one is gone, and what is behind did not take the focus. */
async function expectFocusInside(page: Page, dialog: Locator) {
  await expect(dialog).toBeVisible()
  await expect(page.locator("[role=dialog], [role=alertdialog]")).toHaveCount(1)
  // The focus moves a little after the other one is gone.
  await page.waitForTimeout(100)
  expect(
    await dialog.evaluate((one) => one.contains(document.activeElement))
  ).toBe(true)
}

for (const [device, viewport] of [
  ["a computer", { width: 1280, height: 800 }],
  ["a phone", { width: 390, height: 844 }],
] as const) {
  test.describe(`on ${device}`, () => {
    test.use({ viewport })

    test("what a sheet opens keeps the focus", async ({ page }) => {
      const addresses = await addEverything(page)
      for (const [name, address] of Object.entries(addresses)) {
        await test.step(name, async () => {
          await page.goto(address)
          await button(page, "Supprimer").click()
          await expectFocusInside(page, page.getByRole("alertdialog"))
          await button(page, "Annuler").click()
          if (COMES_BACK.has(name)) {
            await expectFocusInside(page, page.getByRole("dialog"))
          } else {
            await page.goto(address)
          }

          await link(page, "Modifier").click()
          await expectFocusInside(
            page,
            page.getByRole("dialog", { name: /^Modifier / })
          )
        })
      }
    })
  })
}

import { expect, type Page } from "@playwright/test"

import type { components } from "../src/api/schema.d.ts"

import { callApi, dayInParis, signUp, SUPPLEMENT } from "./helpers.ts"

// What the tests of `/me` look for.

export type Supplement = Pick<
  Schemas["MySupplement"],
  "id" | "image_url" | "image_source" | "default_image"
>

export const sheet = (page: Page, name = "Zinc") =>
  page.getByRole("dialog", { name })
export const form = (page: Page) =>
  page.getByRole("dialog", { name: /^(Ajouter un|Modifier le) complément$/ })
export const question = (page: Page) =>
  page.getByRole("alertdialog", { name: /\?$/ })
export const toast = (page: Page, text: string) =>
  page.getByRole("region", { name: "Notifications" }).getByText(text)
export const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true })
export const card = (page: Page, name: string) =>
  page.getByRole("main").getByRole("link", { name })

export const tab = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Rubriques du profil" })
    .getByRole("link", { name: new RegExp(`^${name}`) })

/** A new member on their own page, with some supplements. */
export async function openMyProfile(page: Page, ...supplements: object[]) {
  await page.goto("/register")
  await signUp(page)
  const added: Supplement[] = []
  for (const supplement of supplements) {
    added.push(
      await callApi(page, "POST", "/supplements", {
        ...SUPPLEMENT,
        ...supplement,
      })
    )
  }
  await page.goto("/me")
  await expect(card(page, "Ajouter un complément")).toBeVisible()
  return added
}

/** As when the member comes back to the tab: the page asks for everything again. */
export const comeBack = (page: Page) =>
  page.evaluate(() => {
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }))
  })

type Schemas = components["schemas"]
export type Food = Schemas["FoodResponse"]
export type Meal = Schemas["MealResponse"]
export type Workout = Schemas["WorkoutResponse"]
export type DietDay = Schemas["DietDayResponse"]

export const link = (page: Page, name: string) =>
  page.getByRole("dialog").getByRole("link", { name, exact: true })

export const addFood = (page: Page, food: object) =>
  callApi<Food>(page, "POST", "/foods", {
    name: "Skyr nature",
    unit: "gram",
    nutrition: { energy_kcal: 62, carbs: 4, protein: 11, fiber: 0, fat: 0.2 },
    ...food,
  })

/** What the catalogue finds first. */
export async function findFood(page: Page, search: string): Promise<Food> {
  const query = new URLSearchParams({ search, limit: "1" })
  const [food] = await callApi<Food[]>(page, "GET", `/foods?${query}`)
  return food
}

export const addMeal = (page: Page, meal: object) =>
  callApi<Meal>(page, "POST", "/meals", meal)

export const addWorkout = (page: Page, workout: object) =>
  callApi<Workout>(page, "POST", "/workouts", workout)

export const addDay = (page: Page, day: object) =>
  callApi<DietDay>(page, "POST", "/diet-days", day)

export type WorkoutLog = Schemas["WorkoutLogResponse"]

/** It was done as planned, or with this weight everywhere. */
export const addLog = (
  page: Page,
  { id, tasks }: Workout,
  done_on = dayInParis(),
  weight?: number
) =>
  callApi<WorkoutLog>(page, "POST", `/workouts/${id}/logs`, {
    done_on,
    tasks: tasks.map(({ method, rounds, exercises }) => ({
      method,
      exercises: exercises.map(({ exercise_id, sets }) => ({
        exercise_id,
        sets: (rounds ? Array(rounds).fill(sets[0]) : sets).map(
          ({ weight_kg, reps }) => ({ weight_kg: weight ?? weight_kg, reps })
        ),
      })),
    })),
  })

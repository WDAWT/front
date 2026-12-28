import { expect, test, type Page } from "@playwright/test"

import { callApi, waitForOpening } from "./helpers.ts"
import {
  addDay,
  addFood,
  addMeal,
  addWorkout,
  button,
  card,
  comeBack,
  link,
  openMyProfile,
  question,
  sheet,
  toast,
  type DietDay,
  type Workout,
} from "./my-page.ts"

test.use({ locale: "fr-FR" })

const form = (page: Page) =>
  page.getByRole("dialog", { name: /^(Créer une|Modifier la) journée$/ })
const workoutForm = (page: Page) =>
  page.getByRole("dialog", { name: "Créer une séance" })
const kind = (page: Page, name: string) => page.getByRole("radio", { name })
const OFF = "Diet (OFF)"
const ON = "Entraînement + Diet (ON)"
const TRAINING = "Entraînement Séance seulement"
const workoutTime = (page: Page) => page.getByLabel("Heure de la séance")
const workoutOfDay = (page: Page) => page.getByLabel("Séance de la journée")
const MY_MEALS = "/users/me/meals"
const listMine = (page: Page) =>
  callApi<DietDay[]>(page, "GET", "/users/me/diet-days")

const exercise = (name: string, weight_kg: number | null = 40) => ({
  name,
  sets: [1, 2, 3].map(() => ({ weight_kg, reps: 8, rest_seconds: 90 })),
})
const LEGS = {
  name: "Jambes",
  tasks: [
    { method: "classic", exercises: [exercise("Squat")] },
    {
      method: "circuit",
      rounds: 3,
      rest_seconds: 60,
      exercises: [
        { name: "Fentes", sets: [{ weight_kg: null, reps: 12 }] },
        { name: "Gainage", sets: [{ weight_kg: null, reps: 1 }] },
      ],
    },
  ],
}
const ARMS = {
  name: "Bras",
  tasks: [{ method: "classic", exercises: [exercise("Curl", 12)] }],
}

/** A new member with one meal of 124 kcal. */
async function openWithMeal(page: Page) {
  await openMyProfile(page)
  const { id } = await addFood(page, {})
  return addMeal(page, {
    name: "Collation",
    foods: [{ food_id: id, quantity: 200 }],
  })
}

/** They have a day with this meal at 08:00 and a workout at 18:30 too. */
async function openFullDay(page: Page) {
  const meal = await openWithMeal(page)
  const workout = await addWorkout(page, LEGS)
  const day = await addDay(page, {
    kind: "diet_and_training",
    name: "Lundi",
    meals: [{ time: "08:00", meal_id: meal.id }],
    workout: { time: "18:30", workout_id: workout.id },
  })
  await page.goto("/me/days")
  await expect(card(page, "Lundi")).toBeVisible()
  return { day, workout }
}

test("the workout of a day is created on the way, and nothing typed is lost", async ({
  page,
}) => {
  await openWithMeal(page)
  await page.goto("/me/days")
  await card(page, "Créer une journée").click()
  await expect(kind(page, OFF)).toBeChecked()
  await expect(workoutTime(page)).toHaveCount(0)
  await page.getByLabel("Nom").fill("Lundi")
  await button(page, "Ajouter un repas").click()

  await kind(page, ON).click()
  // Without any workout yet, there is only a way to create one.
  await expect(workoutOfDay(page)).toHaveCount(0)
  await button(page, "Créer la journée").click()
  await expect(page.getByText("Choisis une séance, ou crée-la.")).toBeVisible()

  await button(page, "Créer une séance").click()
  await expect(form(page)).toHaveCount(0)
  await workoutForm(page).getByLabel("Nom").fill("Bras")
  await button(page, "Ajouter une tâche").click()
  await page.getByRole("button", { name: "Classique" }).click()
  await page.getByLabel("Exercice", { exact: true }).fill("Curl")
  await page.getByLabel("Répétitions, Série 1").fill("10")
  await button(page, "Ajouter à la séance").click()
  await button(page, "Créer la séance").click()

  // Back in the day, with the new one.
  await expect(form(page)).toBeVisible()
  await expect(button(page, "Créer une séance")).toBeFocused()
  await expect(page.getByLabel("Nom")).toHaveValue("Lundi")
  await expect(page.getByLabel("Heure de Collation")).toHaveValue("08:00")
  await expect(workoutTime(page)).toHaveValue("18:00")
  await expect(workoutOfDay(page).locator("option:checked")).toHaveText("Bras")
  await expect(page.getByText("Choisis une séance, ou crée-la.")).toBeHidden()
  await workoutTime(page).fill("18:30")
  await button(page, "Créer la journée").click()

  await expect(toast(page, "Journée créée")).toBeVisible()
  await expect(card(page, "Lundi")).toContainText(
    "ON1 repas et 1 séance, de 08:00 à 18:30"
  )
  await expect(card(page, "Lundi")).toContainText("Bras1 tâche")
  const [workout] = await callApi<Workout[]>(page, "GET", "/users/me/workouts")
  expect(await listMine(page)).toMatchObject([
    {
      kind: "diet_and_training",
      name: "Lundi",
      meals: [{ time: "08:00", meal: { name: "Collation" } }],
      workout: { time: "18:30", workout: { id: workout.id, name: "Bras" } },
    },
  ])
})

test("leaving the workout of a day asks first, and only leaves the workout", async ({
  page,
}) => {
  await openWithMeal(page)
  await page.goto("/me/days")
  await card(page, "Créer une journée").click()
  await page.getByLabel("Nom").fill("Lundi")
  await kind(page, ON).click()

  // Nothing is typed: there is nothing to ask.
  await button(page, "Créer une séance").click()
  await button(page, "Retour à la journée").click()
  await expect(form(page)).toBeVisible()
  await expect(button(page, "Créer une séance")).toBeFocused()

  await button(page, "Créer une séance").click()
  await workoutForm(page).getByLabel("Nom").fill("Bras")
  await page.keyboard.press("Escape")
  await expect(question(page)).toBeVisible()
  await button(page, "Rester").click()
  await expect(question(page)).toHaveCount(0)
  await expect(workoutForm(page).getByLabel("Nom")).toHaveValue("Bras")
  await button(page, "Annuler").click()
  await button(page, "Quitter").click()
  await expect(form(page)).toBeVisible()
  await expect(page.getByLabel("Nom")).toHaveValue("Lundi")
  await expect(kind(page, ON)).toBeChecked()
  expect(await callApi(page, "GET", "/users/me/workouts")).toEqual([])
})

test("another kind says what leaves the day, and keeps it until it is saved", async ({
  page,
}) => {
  await openFullDay(page)
  await card(page, "Lundi").click()
  await link(page, "Modifier").click()
  const leaves = page.getByRole("status").filter({ hasText: "tu retires" })
  await expect(leaves).toHaveCount(0)
  await expect(form(page)).toContainText("124 kcal")

  await kind(page, TRAINING).click()
  await expect(leaves).toContainText("tu retires le repas de cette journée.")
  await expect(button(page, "Ajouter un repas")).toHaveCount(0)
  await expect(form(page)).toContainText("2 tâches")
  await expect(form(page)).not.toContainText("kcal")

  await kind(page, OFF).click()
  await expect(leaves).toContainText(
    "tu retires la séance Jambes de cette journée."
  )
  await expect(page.getByLabel("Heure de Collation")).toHaveValue("08:00")
  await expect(workoutTime(page)).toHaveCount(0)

  // With the keyboard too, and nothing was lost.
  await kind(page, OFF).press("ArrowRight")
  await expect(kind(page, ON)).toBeChecked()
  await expect(leaves).toHaveCount(0)
  await expect(workoutTime(page)).toHaveValue("18:30")

  await kind(page, OFF).click()
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  await expect(sheet(page, "Lundi OFF")).toBeVisible()
  await expect(link(page, "Jambes")).toHaveCount(0)
  await page.goBack()
  await expect(card(page, "Lundi")).toContainText("OFF1 repas, à 08:00")
  expect(await listMine(page)).toMatchObject([{ kind: "diet", workout: null }])
  // The workout is still there.
  expect(await callApi(page, "GET", "/users/me/workouts")).toHaveLength(1)
})

test("each mistake about the workout is said, for the kind that holds it", async ({
  page,
}) => {
  await openFullDay(page)
  await card(page, "Créer une journée").click()
  await kind(page, ON).click()
  await page.getByLabel("Nom").fill("Mardi")
  await expect(workoutOfDay(page)).toHaveValue("")
  await button(page, "Créer la journée").click()
  await expect(page.getByText("Choisis une séance, ou crée-la.")).toBeVisible()
  await expect(page.getByText("Ajoute au moins un repas.")).toBeVisible()
  await expect(workoutOfDay(page)).toBeFocused()

  await workoutOfDay(page).selectOption("Jambes")
  await workoutTime(page).fill("")
  await expect(page.getByText("Il faut une heure à la séance.")).toBeVisible()

  // Another kind starts without any error.
  await kind(page, OFF).click()
  await expect(form(page).getByRole("alert")).toHaveCount(0)
  await kind(page, TRAINING).click()
  await expect(form(page).getByRole("alert")).toHaveCount(0)
  await button(page, "Créer la journée").click()
  await expect(page.getByText("Il faut une heure à la séance.")).toBeVisible()
  await expect(page.getByText("Ajoute au moins un repas.")).toHaveCount(0)
  await workoutTime(page).fill("10:00")
  await button(page, "Créer la journée").click()
  await expect(card(page, "Mardi")).toContainText(
    "Entraînement1 séance, à 10:00"
  )
})

test("a member without any meal plans a day with a workout only", async ({
  page,
}) => {
  await openMyProfile(page)
  await addWorkout(page, LEGS)
  await page.goto("/me/days")
  await card(page, "Créer une journée").click()
  await expect(kind(page, TRAINING)).toBeChecked()
  await kind(page, ON).click()
  await expect(
    page.getByText("Tu n'as pas encore de repas.", { exact: false })
  ).toBeVisible()
  await expect(button(page, "Ajouter un repas")).toHaveCount(0)

  await kind(page, TRAINING).click()
  await page.getByLabel("Nom").fill("Samedi")
  await workoutOfDay(page).selectOption("Jambes")
  await expect(form(page)).toContainText("2 tâches")
  await button(page, "Créer la journée").click()

  // Its tasks take the place of the meals.
  await expect(card(page, "Samedi")).toContainText("2 tâches")
  await expect(card(page, "Samedi")).toContainText("Squat3 × 8")
  await expect(card(page, "Samedi")).toContainText("Fentes, gainage")
  await expect(card(page, "Samedi")).not.toContainText("kcal")

  await card(page, "Samedi").click()
  const day = sheet(page, "Samedi Entraînement")
  await expect(day.getByRole("columnheader", { name: "Calories" })).toHaveCount(
    0
  )
  await expect(day).toContainText("Squat")
  await expect(day).toContainText("Circuit")
  await day.getByRole("link", { name: "18:00, Jambes" }).click()
  await expect(sheet(page, "Jambes")).toContainText(
    "Dans 1 journée : Samedi, à 18:00"
  )
  // It only closes what is above.
  await page.goBack()
  await expect(sheet(page, "Jambes")).toBeHidden()
  await expect(day).toBeVisible()
})

test("a day whose workout was deleted asks for another one", async ({
  page,
}) => {
  const { workout } = await openFullDay(page)
  await addWorkout(page, ARMS)
  await callApi(page, "DELETE", `/workouts/${workout.id}`)
  await page.reload()

  await expect(card(page, "Lundi")).toContainText("18:30Séance à choisir")
  await expect(card(page, "Lundi")).toContainText(
    "ON1 repas et 1 séance, de 08:00 à 18:30"
  )
  await card(page, "Lundi").click()
  await expect(sheet(page, "Lundi ON")).toContainText(
    "La séance de cette journée a été supprimée."
  )
  await link(page, "Séance à choisir").click()

  // Its time is still there.
  await expect(workoutTime(page)).toHaveValue("18:30")
  await expect(workoutOfDay(page)).toHaveValue("")
  await button(page, "Enregistrer").click()
  await expect(page.getByText("Choisis une séance, ou crée-la.")).toBeVisible()
  await workoutOfDay(page).selectOption("Bras")
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  await expect(sheet(page, "Lundi ON")).toContainText("1 tâche, 1 exercice")
  expect(await listMine(page)).toMatchObject([
    { workout: { time: "18:30", workout: { name: "Bras" } } },
  ])
})

test("a day whose only workout was deleted leads to its form, without any meal", async ({
  page,
}) => {
  await openMyProfile(page)
  const { id } = await addWorkout(page, ARMS)
  await addDay(page, {
    kind: "training",
    name: "Samedi",
    workout: { time: "18:00", workout_id: id },
  })
  await callApi(page, "DELETE", `/workouts/${id}`)
  await page.goto("/")
  const today = page.getByRole("region", { name: "Ma journée" })
  await today.getByRole("link", { name: "Séance à choisir" }).click()
  await expect(form(page)).toBeVisible()
  await button(page, "Créer une séance").click()
  await expect(workoutForm(page)).toBeVisible()
  await page.keyboard.press("Escape")

  // Nothing of it stays when it is deleted.
  await page.goto("/me/days")
  await card(page, "Samedi").click()
  await button(page, "Supprimer").click()
  await expect(question(page)).toContainText(
    "Supprimer Samedi ?C'est définitif."
  )
  await button(page, "Annuler").click()

  // A new one still has nothing to hold.
  await page.goto("/me/days?add")
  await expect(
    page.getByRole("main").getByRole("link", { name: "Créer une séance" })
  ).toBeVisible()
  await expect(form(page)).toHaveCount(0)
})

test("the form of a day waits for what was just created elsewhere", async ({
  page,
}) => {
  const { day, workout } = await openFullDay(page)
  // Only a second one brings the button that edits the first.
  await addDay(page, {
    kind: "training",
    name: "Mardi",
    workout: { time: "07:00", workout_id: workout.id },
  })
  // The home page only asks for the days again.
  await page.getByRole("link", { name: "Accueil", exact: true }).click()
  await expect(page).toHaveURL("/")
  const arms = await addWorkout(page, ARMS)
  const [{ meals }] = await listMine(page)
  const { id } = await addMeal(page, {
    name: "Dîner",
    foods: [{ food_id: (await addFood(page, {})).id, quantity: 100 }],
  })
  await callApi(page, "PATCH", `/diet-days/${day.id}`, {
    meals: [
      { time: "08:00", meal_id: meals[0].meal.id },
      { time: "20:00", meal_id: id },
    ],
    workout: { time: "18:30", workout_id: arms.id },
  })
  await comeBack(page)
  const main = page.getByRole("main")
  await expect(main.getByText("Dîner")).toBeVisible()
  await main.getByRole("link", { name: "Modifier", exact: true }).click()
  await expect(workoutOfDay(page)).toHaveValue(arms.id)
  await expect(page.getByLabel("Heure de Dîner")).toHaveValue("20:00")
})

test("a workout deleted elsewhere leaves the day being typed", async ({
  page,
}) => {
  const { workout } = await openFullDay(page)
  await card(page, "Lundi").click()
  await link(page, "Modifier").click()
  await page.getByLabel("Notes").fill("À la salle")
  await callApi(page, "DELETE", `/workouts/${workout.id}`)
  await comeBack(page)
  await expect(workoutOfDay(page)).toHaveCount(0)
  await expect(page.getByLabel("Notes")).toHaveValue("À la salle")
  await button(page, "Enregistrer").click()
  await expect(page.getByText("Choisis une séance, ou crée-la.")).toBeVisible()

  // Nothing is left to put in it, and it still stays.
  const [{ id }] = await callApi<{ id: string }[]>(page, "GET", MY_MEALS)
  await callApi(page, "DELETE", `/meals/${id}`)
  await comeBack(page)
  await expect(page.getByLabel(/^Heure de Collation/)).toHaveCount(0)
  await button(page, "Créer une séance").click()
  await expect(workoutForm(page)).toBeVisible()
  await waitForOpening(page)
  await page.keyboard.press("Escape")
  await expect(page.getByLabel("Notes")).toHaveValue("À la salle")
})

test("a visitor reads the workout of a day, and cannot choose another one", async ({
  page,
  browser,
}) => {
  const { workout } = await openFullDay(page)
  const { id } = await callApi<{ id: string }>(page, "GET", "/users/me")
  const visitor = await browser.newPage({ locale: "fr-FR" })
  await visitor.goto(`/users/${id}/days`)
  await card(visitor, "Lundi").click()
  await link(visitor, "Jambes").click()
  await expect(sheet(visitor, "Jambes")).toContainText("2 tâches")
  await expect(sheet(visitor, "Jambes").getByRole("link")).toHaveCount(0)
  await sheet(visitor, "Jambes")
    .getByRole("button", { name: "Revenir à Lundi", exact: true })
    .click()
  await expect(sheet(visitor, "Jambes")).toBeHidden()
  await expect(sheet(visitor, "Lundi ON")).toBeVisible()

  await callApi(page, "DELETE", `/workouts/${workout.id}`)
  await visitor.reload()
  await expect(sheet(visitor, "Lundi ON")).toContainText("Séance à choisir")
  await expect(link(visitor, "Séance à choisir")).toHaveCount(0)
  await visitor.close()
})

test.describe("on a small phone", () => {
  test.use({ viewport: { width: 390, height: 664 }, hasTouch: true })

  test("what is missing in a day shows, further down", async ({ page }) => {
    await openWithMeal(page)
    await page.goto("/me/days?add")
    await waitForOpening(page)
    await page.getByLabel("Nom").fill("Lundi")
    await kind(page, OFF).tap()
    await button(page, "Créer la journée").tap()
    await expect(form(page).getByRole("alert")).toBeInViewport({ ratio: 1 })
    await expect(button(page, "Ajouter un repas")).toBeFocused()

    // There is no workout to choose yet.
    await kind(page, TRAINING).tap()
    await button(page, "Créer la journée").tap()
    await expect(form(page).getByRole("alert")).toBeInViewport({ ratio: 1 })
    await expect(button(page, "Créer une séance")).toBeFocused()
  })
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test("a training day fits, and is written with a finger", async ({
    page,
  }) => {
    const { day } = await openFullDay(page)
    await card(page, "Lundi").tap()
    await expect(sheet(page, "Lundi ON")).toBeVisible()
    await link(page, "Modifier").tap()
    await waitForOpening(page)
    await kind(page, TRAINING).tap()
    await expect(kind(page, TRAINING)).toBeChecked()
    await expect(workoutTime(page)).toHaveCSS("font-size", "16px")
    expect(
      await form(page).evaluate(
        (dialog) => dialog.scrollWidth - dialog.clientWidth
      )
    ).toBe(0)
    await button(page, "Enregistrer").tap()
    await expect(toast(page, "Modifications enregistrées")).toBeVisible()
    expect(await listMine(page)).toMatchObject([
      { id: day.id, kind: "training", meals: [] },
    ])
  })
})

import { expect, test, type Page } from "@playwright/test"

import type { components } from "../src/api/schema.d.ts"

import { callApi, waitForOpening } from "./helpers.ts"
import {
  addLog,
  addWorkout,
  button,
  card,
  openMyProfile,
  question,
  toast,
  type Workout,
} from "./my-page.ts"

type Exercise = components["schemas"]["ExerciseSummaryResponse"]

test.use({ locale: "fr-FR" })

const exercises = (page: Page) =>
  page.getByRole("dialog", { name: "Mes exercices" })
const row = (page: Page, name: string) =>
  exercises(page)
    .getByRole("row")
    .filter({ has: page.getByText(name, { exact: true }) })
const muscleOf = (page: Page, name: string) =>
  page.getByRole("combobox", { name: `Muscle de ${name}`, exact: true })
const small = (page: Page, name: string) =>
  page.getByRole("dialog", { name, exact: true })
const task = (page: Page) =>
  page.getByRole("dialog", { name: /^(Ajouter une|Modifier la) tâche$/ })
const exerciseField = (page: Page) =>
  page.getByRole("combobox", { name: "Exercice", exact: true })
const listMine = (page: Page) =>
  callApi<Exercise[]>(page, "GET", "/users/me/exercises")

const classic = (name: string, reps = 10) => ({
  method: "classic",
  exercises: [{ name, sets: [{ weight_kg: 20, reps, rest_seconds: 90 }] }],
})

/** A new member with a workout of these exercises, on the page of their workouts. */
async function openMyWorkouts(page: Page, ...names: string[]) {
  await openMyProfile(page)
  const workout = await addWorkout(page, {
    name: "Push",
    tasks: names.map((name) => classic(name)),
  })
  await page.goto("/me/workouts")
  await expect(card(page, "Push")).toBeVisible()
  return workout
}

async function openExercises(page: Page) {
  await page
    .getByRole("link", { name: "Mes exercices" })
    .filter({ visible: true })
    .click()
  await waitForOpening(page)
}

async function openTask(page: Page) {
  await page.goto("/me/workouts?add")
  await page.getByLabel("Nom").fill("Bras")
  await button(page, "Ajouter une tâche").click()
  await page.getByRole("button", { name: "Classique" }).click()
  await expect(exerciseField(page)).toBeFocused()
}

test("each exercise gets its muscle, alone or from its name", async ({
  page,
}) => {
  await openMyWorkouts(page, "Développé couché", "Curl haltères", "Truc")
  await openExercises(page)
  await expect(page).toHaveURL("/me/workouts?exercises")
  await expect(exercises(page)).toContainText(
    "3 exercices n'ont pas encore de muscle"
  )
  await expect(row(page, "Truc")).toContainText("Push")

  await button(page, "Les remplir d'après les noms").click()
  await expect(muscleOf(page, "Développé couché")).toHaveValue("chest")
  await expect(muscleOf(page, "Curl haltères")).toHaveValue("biceps")
  await expect(exercises(page)).toContainText("Truc n'a pas encore de muscle")
  // Nothing more can be guessed: the button is gone, but not the focus.
  await expect(button(page, "Les remplir d'après les noms")).toHaveCount(0)
  await expect(button(page, "Créer un exercice")).toBeFocused()

  await muscleOf(page, "Truc").selectOption("Dos")
  await expect(exercises(page)).not.toContainText("n'a pas encore de muscle")
  await expect
    .poll(async () => (await listMine(page)).map(({ muscle }) => muscle))
    .toEqual(["biceps", "chest", "back"])
})

test("an exercise is created, found, then renamed everywhere", async ({
  page,
}) => {
  await openMyWorkouts(page, "Squat")
  await openExercises(page)

  await button(page, "Créer un exercice").click()
  const form = small(page, "Créer un exercice")
  await button(page, "Créer").click()
  await expect(form.getByLabel("Nom")).toHaveAccessibleDescription(/.+/)
  await form.getByLabel("Nom").fill("Curl marteau")
  await expect(form.getByLabel("Muscle travaillé")).toHaveValue("biceps")
  await form.getByLabel("Muscle travaillé").selectOption("Avant-bras")
  await button(page, "Créer").click()
  await expect(toast(page, "Exercice créé")).toBeVisible()
  await expect(form).toBeHidden()
  await expect(row(page, "Curl marteau")).toContainText("Dans aucune séance")
  expect(await listMine(page)).toMatchObject([
    { name: "Curl marteau", muscle: "forearms", workouts: [], times_done: 0 },
    { name: "Squat", muscle: null, workouts: ["Push"] },
  ])

  await page.getByLabel("Chercher un exercice").fill("SQU")
  await expect(row(page, "Curl marteau")).toHaveCount(0)
  await button(page, "Renommer Squat").click()
  await small(page, "Renommer l'exercice")
    .getByLabel("Nom")
    .fill("Squat arrière")
  await button(page, "Renommer").click()
  await expect(toast(page, "Exercice renommé")).toBeVisible()
  await expect(row(page, "Squat arrière")).toContainText("Push")
  // The same one, further in the list.
  await expect(button(page, "Renommer Squat arrière")).toBeFocused()

  await page.getByLabel("Chercher un exercice").fill("zzz")
  await expect(exercises(page).getByRole("status").last()).toContainText(
    "Aucun exercice pour « zzz »."
  )
  await exercises(page).getByRole("button", { name: "Fermer" }).click()
  await expect(page).toHaveURL("/me/workouts")
  await expect(card(page, "Push")).toContainText("Squat arrière")
})

test("two exercises that are the same become one", async ({ page }) => {
  const workout = await openMyWorkouts(page, "Extension", "Poulie triceps")
  await addLog(page, workout)
  await openExercises(page)

  // One cannot be created twice, whatever its capitals and its accents.
  await button(page, "Créer un exercice").click()
  await page.getByLabel("Nom", { exact: true }).fill("éxtension ")
  await expect(small(page, "Créer un exercice")).toContainText(
    "Tu as déjà « Extension »."
  )
  await expect(button(page, "Créer")).toBeDisabled()
  await button(page, "Annuler").click()
  await question(page).getByRole("button", { name: "Quitter" }).click()

  await button(page, "Renommer Extension").click()
  await page.getByLabel("Nom", { exact: true }).fill("poulie triceps")
  await expect(small(page, "Renommer l'exercice")).toContainText(
    /sa séance rejoint la courbe de «\sPoulie triceps\s»/
  )
  await button(page, "Fusionner").click()
  await expect(toast(page, "Exercices fusionnés")).toBeVisible()
  await expect(row(page, "Extension")).toHaveCount(0)
  await expect(button(page, "Créer un exercice")).toBeFocused()
  expect(await listMine(page)).toMatchObject([
    { name: "Poulie triceps", times_done: 1 },
  ])
})

test("an exercise is deleted, or hidden once it was done", async ({ page }) => {
  const workout = await openMyWorkouts(page, "Squat")
  await callApi(page, "POST", "/exercises", { name: "Fentes" })
  await openExercises(page)

  await button(page, "Supprimer Squat").click()
  const used = page.getByRole("alertdialog", {
    name: "Squat est dans tes séances",
  })
  await expect(used).toContainText("Il est dans Push.")
  await expect(used.getByRole("button")).toHaveCount(1)
  await used.getByRole("button", { name: "Fermer" }).click()

  await button(page, "Supprimer Fentes").click()
  await expect(question(page)).toContainText("Tu ne l'as jamais fait.")
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(toast(page, "Exercice supprimé")).toBeVisible()
  await expect(row(page, "Fentes")).toHaveCount(0)

  await addLog(page, workout)
  await callApi(page, "DELETE", `/workouts/${workout.id}`)
  await page.reload()
  await button(page, "Supprimer Squat").click()
  await expect(question(page)).toContainText("reste dans ton historique")
  await question(page).getByRole("button", { name: "Retirer" }).click()
  await expect(toast(page, "Exercice retiré de ta liste")).toBeVisible()
  await expect(exercises(page)).toContainText("Aucun pour l'instant.")
})

test("an exercise can take the place of one that left the list", async ({
  page,
}) => {
  const before = await openMyWorkouts(page, "Développé couché")
  await addLog(page, before)
  await callApi(page, "DELETE", `/workouts/${before.id}`)
  const [{ id }] = await listMine(page)
  await callApi(page, "DELETE", `/exercises/${id}`)
  await addWorkout(page, {
    name: "Pecs",
    tasks: [classic("Développé barre")],
  })
  await page.reload()
  await openExercises(page)
  await expect(row(page, "Développé couché")).toHaveCount(0)

  // Only the API knows it: it still has its curve.
  await button(page, "Renommer Développé barre").click()
  await page.getByLabel("Nom", { exact: true }).fill("Développé couché")
  await button(page, "Renommer").click()
  await expect(small(page, "Renommer l'exercice")).toContainText(
    "Tu as déjà « Développé couché »."
  )
  await button(page, "Fusionner").click()
  await expect(toast(page, "Exercices fusionnés")).toBeVisible()
  await expect(row(page, "Développé couché")).toContainText("Pecs")
  expect(await listMine(page)).toMatchObject([
    { name: "Développé couché", workouts: ["Pecs"], times_done: 1 },
  ])
})

test("created again for another muscle, an exercise starts from nothing", async ({
  page,
}) => {
  const before = await openMyWorkouts(page, "Tirage")
  await addLog(page, before)
  const [former] = await listMine(page)
  await callApi(page, "PATCH", `/exercises/${former.id}`, { muscle: "back" })
  await callApi(page, "DELETE", `/workouts/${before.id}`)
  await page.reload()
  await openExercises(page)
  await button(page, "Supprimer Tirage").click()
  await expect(question(page)).toContainText(
    "Pour le retrouver, recrée-le avec le même nom et le même muscle."
  )
  await question(page).getByRole("button", { name: "Retirer" }).click()
  await expect(row(page, "Tirage")).toHaveCount(0)

  const create = async (muscle: string) => {
    await button(page, "Créer un exercice").click()
    await page.getByLabel("Nom", { exact: true }).fill("Tirage")
    await page.getByLabel("Muscle travaillé").selectOption(muscle)
    await button(page, "Créer").click()
    await expect(row(page, "Tirage")).toBeVisible()
    return listMine(page)
  }
  const [other] = await create("Biceps")
  expect(other).toMatchObject({ muscle: "biceps", times_done: 0 })
  expect(other.id).not.toBe(former.id)

  // The former one still has its history, with its own muscle.
  await callApi(page, "DELETE", `/exercises/${other.id}`)
  await page.reload()
  await expect(exercises(page)).toContainText("Aucun pour l'instant.")
  expect(await create("Dos")).toMatchObject([
    { id: former.id, muscle: "back", times_done: 1 },
  ])
})

test("a wrong muscle is corrected, then the former history comes back", async ({
  page,
}) => {
  const before = await openMyWorkouts(page, "Tirage")
  await addLog(page, before)
  const [former] = await listMine(page)
  await callApi(page, "PATCH", `/exercises/${former.id}`, { muscle: "back" })
  await callApi(page, "DELETE", `/workouts/${before.id}`)
  await callApi(page, "DELETE", `/exercises/${former.id}`)
  const [task] = classic("Tirage").exercises
  const after = await addWorkout(page, {
    name: "Pull",
    tasks: [{ method: "classic", exercises: [{ ...task, muscle: "biceps" }] }],
  })
  await addLog(page, after)
  await page.reload()
  await openExercises(page)
  await muscleOf(page, "Tirage").selectOption("Dos")
  await expect
    .poll(() => listMine(page))
    .toMatchObject([{ muscle: "back", times_done: 1 }])

  // Under another name, then under its own: both are the same exercise.
  for (const [from, to] of [
    ["Tirage", "Tirage barre"],
    ["Tirage barre", "Tirage"],
  ]) {
    await button(page, `Renommer ${from}`).click()
    await page.getByLabel("Nom", { exact: true }).fill(to)
    await button(page, "Renommer").click()
    if (to === "Tirage") await button(page, "Fusionner").click()
    await expect(small(page, "Renommer l'exercice")).toBeHidden()
  }
  await expect(toast(page, "Exercices fusionnés")).toBeVisible()
  expect(await listMine(page)).toMatchObject([
    { id: former.id, name: "Tirage", workouts: ["Pull"], times_done: 2 },
  ])
})

test("leaving a name that was typed asks first", async ({ page }) => {
  await openMyWorkouts(page, "Squat")
  await openExercises(page)
  await button(page, "Créer un exercice").click()
  await page.getByLabel("Nom", { exact: true }).fill("Fentes")
  await waitForOpening(page)
  await page.keyboard.press("Escape")
  await question(page).getByRole("button", { name: "Rester" }).click()
  await expect(page.getByLabel("Nom", { exact: true })).toHaveValue("Fentes")

  await page.goBack()
  await expect(question(page)).toBeVisible()
  await question(page).getByRole("button", { name: "Quitter" }).click()
  await expect(page).toHaveURL("/me/workouts")
  await expect(exercises(page)).toBeHidden()
  expect(await listMine(page)).toHaveLength(1)
})

test("a workout uses the exercises that are there, or new ones", async ({
  page,
}) => {
  await openMyWorkouts(page, "Développé couché", "Développé militaire", "Dips")
  await openTask(page)
  await page.keyboard.type("DEV")
  await expect(page.getByRole("option")).toHaveText([
    /^Développé couché/,
    /^Développé militaire/,
  ])
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Enter")
  await expect(exerciseField(page)).toHaveValue("Développé militaire")
  await expect(page.getByRole("option")).toHaveCount(0)

  // Escape closes the names, and nothing else.
  await exerciseField(page).fill("di")
  await expect(page.getByRole("option", { name: "Dips" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("option")).toHaveCount(0)
  await expect(exerciseField(page)).toHaveValue("di")
  await exerciseField(page).fill("dips")
  await expect(page.getByRole("option", { name: "Dips" })).toBeVisible()
  // One click is enough while the names are there. They hide the rest from screen readers.
  await task(page).getByText("Ajouter à la séance").click()
  await expect(task(page)).toBeHidden()

  await button(page, "Ajouter une tâche").click()
  await page.getByRole("button", { name: "Classique" }).click()
  await exerciseField(page).fill("Curl marteau")
  await page.getByLabel("Poids").first().focus()
  await expect(task(page)).toContainText("Curl marteau")
  await page
    .getByRole("combobox", { name: /Muscle/ })
    .selectOption("Avant-bras")
  await button(page, "Ajouter à la séance").click()
  await button(page, "Créer la séance").click()
  await expect(toast(page, "Séance créée")).toBeVisible()

  expect(await listMine(page)).toMatchObject([
    { name: "Curl marteau", muscle: "forearms", workouts: ["Bras"] },
    { name: "Développé couché", workouts: ["Push"] },
    { name: "Développé militaire", workouts: ["Push"] },
    // Written with the capitals of the one that was there.
    { name: "Dips", workouts: ["Push", "Bras"] },
  ])
})

test("a set may ask for a number of repetitions between two", async ({
  page,
}) => {
  await openMyWorkouts(page, "Squat")
  await openTask(page)
  await page.keyboard.type("Squat")
  const reps = page.getByLabel(/^Répétitions/)
  await reps.first().fill("12-8")
  await button(page, "Ajouter à la séance").click()
  await expect(task(page)).toContainText("8, ou 8-12 pour une fourchette.")
  await expect(reps.first()).toHaveAttribute("aria-invalid", "true")

  await reps.first().fill("8-12")
  await expect(reps.last()).toHaveValue("8-12")
  await button(page, "Ajouter à la séance").click()
  await button(page, "Créer la séance").click()
  await expect(card(page, "Bras")).toContainText("8-12")
  const workouts = await callApi<Workout[]>(page, "GET", "/users/me/workouts")
  const workout = workouts.find(({ name }) => name === "Bras")!
  expect(workout.tasks[0].exercises[0].sets[0]).toMatchObject({
    reps: 8,
    reps_max: 12,
  })

  await card(page, "Bras").click()
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Modifier", exact: true })
    .click()
  await button(page, "Modifier Squat").click()
  await expect(reps.first()).toHaveValue("8-12")
})

test.describe("on a phone, in English", () => {
  test.use({
    locale: "en-GB",
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })

  test("the list and the names stay inside the screen", async ({ page }) => {
    await page.goto("/register")
    await page
      .getByLabel("Username")
      .fill(`Test ${crypto.randomUUID()}`.slice(0, 18))
    await page.getByLabel("E-mail").fill(`${crypto.randomUUID()}@example.com`)
    await page.getByLabel("Password", { exact: true }).fill("a long password")
    await page.getByRole("button", { name: "Create my account" }).click()
    await expect(page).toHaveURL("/")
    await addWorkout(page, {
      name: "Push",
      tasks: [classic("Développé couché avec des haltères très lourds")],
    })
    await page.goto("/me/workouts")
    const width = () =>
      page.evaluate(() => document.documentElement.scrollWidth)
    expect(await width()).toBe(390)
    await page
      .getByRole("link", { name: "Exercises" })
      .filter({ visible: true })
      .tap()
    await waitForOpening(page)
    await expect(
      page.getByRole("dialog", { name: "My exercises" })
    ).toContainText("Développé couché")
    expect(await width()).toBe(390)
  })
})

import { expect, test, type Locator, type Page } from "@playwright/test"

import { API, callApi, holdAnswer, waitForOpening } from "./helpers.ts"
import {
  addDay,
  addWorkout,
  button,
  card,
  comeBack,
  link,
  openMyProfile,
  question,
  sheet,
  tab,
  toast,
  type DietDay,
  type Workout,
} from "./my-page.ts"

test.use({ locale: "fr-FR" })

const form = (page: Page) =>
  page.getByRole("dialog", { name: /^(Créer une|Modifier la) séance$/ })
const methods = (page: Page) =>
  page.getByRole("dialog", { name: "Choisir la méthode de travail" })
const task = (page: Page) =>
  page.getByRole("dialog", { name: /^(Ajouter une|Modifier la) tâche$/ })
const listMine = (page: Page) =>
  callApi<Workout[]>(page, "GET", "/users/me/workouts")
/** The number is the length of the list. */
const countedTab = (page: Page) =>
  page.getByRole("link", { name: "Séances 1", exact: true })
const opensOf = (page: Page) => form(page).locator("[data-task]")
const valuesOf = (fields: Locator) =>
  fields.evaluateAll((inputs: HTMLInputElement[]) =>
    inputs.map(({ value }) => value)
  )

const set = (weight_kg: number | null, reps: number, rest_seconds = 90) => ({
  weight_kg,
  reps,
  rest_seconds,
})
const CURL = {
  method: "classic",
  exercises: [{ name: "Curl", sets: [set(12, 10), set(12, 10)] }],
}
const PLANK = {
  method: "classic",
  exercises: [{ name: "Gainage", sets: [set(null, 1)] }],
}

/** A new member, on the page of their workouts. */
async function openMyWorkouts(page: Page) {
  await openMyProfile(page)
  await tab(page, "Séances").click()
  await expect(card(page, "Créer ma première séance")).toBeVisible()
}

async function chooseMethod(page: Page, name: string) {
  await button(page, "Ajouter une tâche").click()
  await methods(page).getByRole("button", { name }).click()
  await expect(task(page)).toBeVisible()
}

test("a workout mixes tasks of several methods", async ({ page }) => {
  await openMyWorkouts(page)
  await card(page, "Créer ma première séance").click()
  await expect(page).toHaveURL("/me/workouts?add")
  await page.getByLabel("Nom").fill("  Push ")
  await page.getByLabel("Description").fill("Pectoraux et triceps")

  // A top set, then lighter sets.
  await chooseMethod(page, "Top set / Back-off")
  await expect(page.getByLabel("Exercice", { exact: true })).toBeFocused()
  await page.keyboard.type("Développé couché")
  await page.getByLabel("Poids, Top set").fill("60")
  await page.getByLabel("Poids, Back-off 1").fill("52,5")
  await expect(page.getByLabel("Poids, Back-off 3")).toHaveValue("52,5")
  await expect(task(page)).toContainText("1 × 5 à 60 kg, puis 3 × 8 à 52,5 kg")
  await button(page, "Ajouter à la séance").click()

  // Two exercises that follow each other, at bodyweight for the second one.
  await chooseMethod(page, "Superset")
  await page.getByLabel("Nom de l'exercice 1").fill("Curl")
  await page.getByLabel("Poids, Curl").fill("12")
  await page.getByLabel("Nom de l'exercice 2").fill("Dips")
  await page.getByLabel("Répétitions, Dips").fill("15")
  await page.getByLabel("Repos après les deux").fill("75")
  await expect(task(page)).toContainText("3 séries, repos 1 min 15")
  await button(page, "Ajouter à la séance").click()

  await expect(form(page)).toContainText("2 tâches")
  await expect(form(page)).toContainText("3 exercices")
  // What was typed before the tasks is still there.
  await expect(page.getByLabel("Nom")).toHaveValue("  Push ")
  await button(page, "Créer la séance").click()

  await expect(toast(page, "Séance créée")).toBeVisible()
  await expect(page).toHaveURL("/me/workouts")
  await expect(card(page, "Push")).toContainText("2 tâches")
  await expect(card(page, "Push")).toContainText("Curl + Dips")
  await expect(countedTab(page)).toBeVisible()
  expect(await listMine(page)).toMatchObject([
    {
      name: "Push",
      description: "Pectoraux et triceps",
      tasks: [
        {
          method: "top_set",
          rounds: null,
          rest_seconds: null,
          exercises: [
            {
              name: "Développé couché",
              sets: [
                set(60, 5, 180),
                set(52.5, 8, 120),
                set(52.5, 8, 120),
                set(52.5, 8, 120),
              ],
            },
          ],
        },
        {
          method: "superset",
          rounds: 3,
          rest_seconds: 75,
          exercises: [
            {
              name: "Curl",
              sets: [{ weight_kg: 12, reps: 12, rest_seconds: null }],
            },
            {
              name: "Dips",
              sets: [{ weight_kg: null, reps: 15, rest_seconds: null }],
            },
          ],
        },
      ],
    },
  ])

  await button(page, "Voir").click()
  await expect(sheet(page, "Push")).toContainText("Pectoraux et triceps")
  await expect(
    sheet(page, "Push").getByRole("row", { name: "Back-off 1 à 3" })
  ).toContainText("52,5 kg")
  await expect(
    sheet(page, "Push").getByRole("row", { name: "Dips" })
  ).toContainText("Poids du corps")
  await page.goBack()
  await expect(page).toHaveURL("/me/workouts")
})

test("the four other methods are saved as they are typed", async ({ page }) => {
  await openMyWorkouts(page)
  await page.goto("/me/workouts?add")
  await page.getByLabel("Nom").fill("Tout")

  await chooseMethod(page, "Classique")
  await page.getByLabel("Exercice", { exact: true }).fill("Squat")
  await page.getByLabel("Poids, Série 1").fill("80")
  // One more set copies the last one.
  await page.getByLabel("Poids, Série 4").fill("70")
  await button(page, "Plus").click()
  expect(await valuesOf(page.getByLabel(/^Poids, Série/))).toEqual([
    "80",
    "80",
    "80",
    "70",
    "70",
  ])
  await button(page, "Ajouter à la séance").click()

  await chooseMethod(page, "Drop set")
  await page.getByLabel("Exercice", { exact: true }).fill("Triceps")
  for (const [rank, weight] of ["25", "20", "15"].entries()) {
    await page.getByLabel(`Poids, Série ${rank + 1}`).fill(weight)
  }
  await button(page, "Ajouter à la séance").click()

  await chooseMethod(page, "Bi-set")
  await page.getByLabel("Nom de l'exercice 1").fill("Élévations latérales")
  await page.getByLabel("Nom de l'exercice 2").fill("Élévations frontales")
  await page.getByLabel("Repos après les deux").fill("")
  await button(page, "Ajouter à la séance").click()

  await chooseMethod(page, "Circuit")
  for (const [rank, name] of ["Pompes", "Dips", "Fentes"].entries()) {
    await page.getByLabel(`Nom de l'exercice ${rank + 1}`).fill(name)
  }
  await button(page, "Ajouter un exercice").click()
  await page.getByLabel("Nom de l'exercice 4").fill("Gainage")
  await button(page, "Monter Gainage").click()
  await button(page, "Retirer Dips").click()
  await button(page, "Ajouter à la séance").click()

  await page.getByLabel("Nom").press("Enter")
  await expect(toast(page, "Séance créée")).toBeVisible()
  const [{ tasks }] = await listMine(page)
  expect(tasks).toMatchObject([
    { method: "classic", rounds: null },
    {
      method: "drop_set",
      exercises: [{ sets: [set(25, 10, 0), set(20, 10, 0), set(15, 10, 90)] }],
    },
    { method: "bi_set", rounds: 3, rest_seconds: 0 },
    {
      method: "circuit",
      rounds: 3,
      rest_seconds: 60,
      exercises: [{ name: "Pompes" }, { name: "Gainage" }, { name: "Fentes" }],
    },
  ])
  expect(tasks[0].exercises[0].sets).toHaveLength(5)
})

test("the number of sets can be typed", async ({ page }) => {
  await openMyWorkouts(page)
  await page.goto("/me/workouts?add")
  await chooseMethod(page, "Classique")
  const sets = page.getByLabel(/^Poids, Série/)
  await page.getByLabel("Poids, Série 2").fill("40")

  // « 1 » is on the way to « 12 »: it must not cut the sets.
  const count = page.getByLabel("Séries", { exact: true })
  await count.click()
  await count.press("Control+a")
  await page.keyboard.type("1")
  await expect(sets).toHaveCount(1)
  await page.keyboard.type("2")
  await expect(sets).toHaveCount(12)
  await expect(page.getByLabel("Poids, Série 2")).toHaveValue("40")
  // One more copies the last one.
  await page.getByLabel("Poids, Série 12").fill("50")
  await button(page, "Plus").click()
  await expect(page.getByLabel("Poids, Série 13")).toHaveValue("50")

  // The limit of the API.
  await count.fill("99")
  await page.keyboard.press("Tab")
  await expect(sets).toHaveCount(50)
  await expect(count).toHaveValue("50")
  await expect(button(page, "Plus")).toBeDisabled()

  // The dialog changes its height, and what is typed counts at the first click.
  await page.getByLabel("Exercice", { exact: true }).fill("Curl")
  await count.click()
  await count.press("Control+a")
  await page.keyboard.type("2")
  await button(page, "Ajouter à la séance").click()
  await expect(form(page)).toContainText("Classique : 2 × 10")
})

test("typing in the first set leaves alone those that are different", async ({
  page,
}) => {
  await openMyWorkouts(page)
  await page.goto("/me/workouts?add")
  await chooseMethod(page, "Classique")
  const weights = page.getByLabel(/^Poids, Série/)
  const reps = page.getByLabel(/^Répétitions, Série/)
  await weights.first().fill("60")
  await expect.poll(() => valuesOf(weights)).toEqual(["60", "60", "60", "60"])
  // One at bodyweight, and one that is done once.
  await weights.nth(2).fill("")
  await reps.last().fill("1")

  await weights.first().click()
  await page.keyboard.press("End")
  for (const key of ["Backspace", "Backspace", "6", "5"]) {
    await page.keyboard.press(key)
  }
  await expect.poll(() => valuesOf(weights)).toEqual(["65", "65", "", "65"])
  await reps.first().click()
  await page.keyboard.press("End")
  for (const key of ["Backspace", "2"]) await page.keyboard.press(key)
  await expect.poll(() => valuesOf(reps)).toEqual(["12", "12", "12", "1"])
})

test("another method keeps what was typed", async ({ page }) => {
  await openMyWorkouts(page)
  await page.goto("/me/workouts?add")
  await chooseMethod(page, "Classique")
  await page.getByLabel("Exercice", { exact: true }).fill("Curl")
  await page.getByLabel("Poids, Série 1").fill("20")

  await button(page, "Changer").click()
  await expect(
    methods(page).getByRole("button", { name: "Classique" })
  ).toHaveAttribute("aria-pressed", "true")
  await methods(page).getByRole("button", { name: "Drop set" }).click()
  await expect(page.getByLabel("Exercice", { exact: true })).toHaveValue("Curl")
  // Said, never refused.
  const warning = page.getByText("La série 2 n'est pas plus légère")
  await expect(warning).toBeVisible()
  await page.getByLabel("Poids, Série 2").fill("15")
  await page.getByLabel("Poids, Série 3").fill("10")
  await page.getByLabel("Poids, Série 4").fill("5")
  await expect(warning).toBeHidden()
  await page.getByLabel("Poids, Série 4").fill("12")
  await expect(page.getByText("La série 4 n'est pas plus légère")).toBeVisible()
  // One click too many takes nothing away.
  await button(page, "Changer").click()
  await methods(page).getByRole("button", { name: "Circuit" }).click()
  await expect(page.getByLabel(/^Poids/)).toHaveCount(3)
  await button(page, "Changer").click()
  await methods(page).getByRole("button", { name: "Drop set" }).click()
  await expect
    .poll(() => valuesOf(page.getByLabel(/^Poids, Série/)))
    .toEqual(["20", "15", "10", "12"])
  await button(page, "Ajouter à la séance").click()
  await expect(form(page)).toContainText("Drop set : 4 × 10, de 10 à 20 kg")
})

test("each mistake is written at its place, and what was typed stays", async ({
  page,
}) => {
  await openMyWorkouts(page)
  await page.goto("/me/workouts?add")
  await button(page, "Créer la séance").click()
  await expect(page.getByText("Il faut un nom.")).toBeVisible()
  const empty = page.getByText("Ajoute au moins une tâche.")
  await expect(empty).toBeVisible()

  await chooseMethod(page, "Classique")
  await button(page, "Ajouter à la séance").click()
  await expect(page.getByText("Il faut le nom de l'exercice.")).toBeVisible()
  await expect(page.getByLabel("Exercice", { exact: true })).toBeFocused()
  await page.keyboard.type("Curl")
  await expect(page.getByText("Il faut le nom de l'exercice.")).toBeHidden()

  await page.getByLabel("Poids, Série 2").fill("lourd")
  await page.getByLabel("Répétitions, Série 3").fill("")
  await page.getByLabel("Repos en secondes, Série 4").fill("9999")
  await button(page, "Ajouter à la séance").click()
  await expect(task(page).getByRole("alert")).toHaveCount(3)
  await expect(page.getByLabel("Poids, Série 2")).toBeFocused()
  await page.getByLabel("Poids, Série 2").fill("12")
  await page.getByLabel("Répétitions, Série 3").fill("8")
  await page.getByLabel("Repos en secondes, Série 4").fill("60")
  await expect(task(page).getByRole("alert")).toHaveCount(0)
  await page.keyboard.press("Enter")
  await expect(form(page)).toContainText("Curl")
  await expect(empty).toBeHidden()

  // Nothing answers: the form says it and keeps everything.
  await page.getByLabel("Nom").fill("Bras")
  await page.route(`${API}/workouts`, (route) => route.abort())
  await button(page, "Créer la séance").click()
  await expect(toast(page, "Impossible de joindre le serveur.")).toBeVisible()
  await expect(form(page)).toContainText("Curl")
  await page.unroute(`${API}/workouts`)
  await page.getByLabel("Nom").press("Enter")
  await expect(toast(page, "Séance créée")).toBeVisible()
  expect(await listMine(page)).toHaveLength(1)
})

test("leaving a task asks first, and only leaves the task", async ({
  page,
}) => {
  await openMyWorkouts(page)
  await card(page, "Créer ma première séance").click()
  await page.getByLabel("Nom").fill("Bras")

  // Nothing is chosen yet: nothing to ask.
  await button(page, "Ajouter une tâche").click()
  await expect(
    methods(page).getByRole("button", { name: "Classique" })
  ).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(button(page, "Ajouter une tâche")).toBeFocused()

  await chooseMethod(page, "Circuit")
  await button(page, "Annuler").click()
  await expect(question(page)).toBeHidden()
  await expect(form(page)).toContainText("0 tâche")

  await chooseMethod(page, "Bi-set")
  await page.getByLabel("Nom de l'exercice 1").fill("Curl")
  await button(page, "Changer").click()
  // From the methods, the way back is the task.
  await page.keyboard.press("Escape")
  await expect(page.getByLabel("Nom de l'exercice 1")).toHaveValue("Curl")
  // The Back button of the browser leaves the whole form.
  await page.goBack()
  await expect(question(page)).toBeVisible()
  await button(page, "Rester").click()
  // It takes a moment to go: what comes next would be for it.
  await expect(question(page)).toHaveCount(0)
  await expect(page).toHaveURL("/me/workouts?add")
  await expect(page.getByLabel("Nom de l'exercice 1")).toHaveValue("Curl")
  for (const leave of [
    () => page.keyboard.press("Escape"),
    () => button(page, "Retour à la séance").click(),
    () => button(page, "Annuler").click(),
  ]) {
    await leave()
    await expect(question(page)).toBeVisible()
    await button(page, "Rester").click()
    await expect(question(page)).toHaveCount(0)
    await expect(page.getByLabel("Nom de l'exercice 1")).toHaveValue("Curl")
  }
  await page.keyboard.press("Escape")
  await button(page, "Quitter").click()
  await expect(page.getByLabel("Nom")).toHaveValue("Bras")
  await expect(form(page)).toContainText("0 tâche")

  // The workout asks too, once.
  await page.keyboard.press("Escape")
  await expect(question(page)).toBeVisible()
  await button(page, "Quitter").click()
  await expect(page).toHaveURL("/me/workouts")
})

test("the tasks change with the keyboard, and the focus follows", async ({
  page,
}) => {
  await openMyWorkouts(page)
  const { id } = await addWorkout(page, {
    name: "Bras",
    tasks: [
      CURL,
      PLANK,
      { ...CURL, exercises: [{ ...CURL.exercises[0], name: "Dips" }] },
    ],
  })
  await page.goto(`/me/workouts?edit=${id}`)
  await expect(button(page, "Monter Curl")).toBeDisabled()
  await expect(button(page, "Descendre Dips")).toBeDisabled()

  await button(page, "Monter Dips").focus()
  await page.keyboard.press("Enter")
  await expect(button(page, "Monter Dips")).toBeFocused()
  await page.keyboard.press("Enter")
  // It cannot go higher: the other button has the focus.
  await expect(button(page, "Descendre Dips")).toBeFocused()
  await expect(opensOf(page)).toContainText(["Dips", "Curl", "Gainage"])

  await expect(button(page, "Modifier Curl")).toHaveAccessibleDescription(
    "Classique : 2 × 10 à 12 kg, repos 1 min 30"
  )
  await button(page, "Modifier Curl").focus()
  await page.keyboard.press("Enter")
  await expect(button(page, "Retour à la séance")).toBeFocused()
  await page.getByLabel("Poids, Série 1").fill("14")
  await page.getByLabel("Poids, Série 1").press("Enter")
  await expect(button(page, "Modifier Curl")).toBeFocused()
  await expect(button(page, "Modifier Curl")).toContainText("2 × 10 à 14 kg")

  await button(page, "Retirer Gainage").press("Enter")
  await expect(button(page, "Retirer Curl")).toBeFocused()
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  const [{ tasks }] = await listMine(page)
  expect(tasks.map(({ exercises }) => exercises[0].name)).toEqual([
    "Dips",
    "Curl",
  ])
})

test("a workout is edited, copied, then deleted, and its day keeps its time", async ({
  page,
}) => {
  await openMyWorkouts(page)
  const workout = await addWorkout(page, { name: "Bras", tasks: [CURL] })
  await addDay(page, {
    name: "Samedi",
    kind: "training",
    meals: [],
    workout: { time: "10:00", workout_id: workout.id },
  })
  await page.reload()
  await expect(card(page, "Bras")).toContainText("Samedi")

  await card(page, "Bras").click()
  await expect(sheet(page, "Bras")).toContainText(
    "Dans 1 journée : Samedi, à 10:00"
  )
  await link(page, "Modifier").click()
  await page.getByLabel("Nom").fill("Bras lourds")
  await button(page, "Enregistrer").click()
  // Back on the sheet, which already shows it.
  await expect(sheet(page, "Bras lourds")).toBeVisible()

  await link(page, "Dupliquer").click()
  await expect(page.getByLabel("Nom")).toHaveValue("Bras lourds (copie)")
  await button(page, "Créer la séance").click()
  await expect(page).toHaveURL("/me/workouts")
  await expect(card(page, "Bras lourds (copie)")).toBeVisible()
  expect(await listMine(page)).toHaveLength(2)

  await card(page, "Bras lourds (copie)").click()
  await button(page, "Supprimer").click()
  await expect(question(page)).toContainText("dans aucune journée")
  await question(page).getByRole("button", { name: "Annuler" }).click()
  await sheet(page, "Bras lourds (copie)")
    .getByRole("button", { name: "Fermer" })
    .click()

  await card(page, "Bras lourds").first().click()
  await button(page, "Supprimer").click()
  await expect(question(page)).toContainText("dans 1 journée : Samedi")
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(toast(page, "Séance supprimée")).toBeVisible()
  await expect(card(page, "Bras lourds")).toHaveCount(1)
  expect(
    await callApi<DietDay[]>(page, "GET", "/users/me/diet-days")
  ).toMatchObject([
    { name: "Samedi", workout: { time: "10:00", workout: null } },
  ])
})

test("nothing opens above a workout that is being saved", async ({ page }) => {
  await openMyWorkouts(page)
  await page.goto("/me/workouts?add")
  await page.getByLabel("Nom").fill("Bras")
  await chooseMethod(page, "Classique")
  await page.getByLabel("Exercice", { exact: true }).fill("Curl")
  await button(page, "Ajouter à la séance").click()

  const answer = await holdAnswer(page, "POST", /\/workouts$/)
  await button(page, "Créer la séance").click()
  await button(page, "Ajouter une tâche").click()
  await button(page, "Modifier Curl").click()
  await expect(form(page)).toBeVisible()
  answer()
  await expect(toast(page, "Séance créée")).toBeVisible()
  await expect(form(page)).toBeHidden()
  expect(await listMine(page)).toHaveLength(1)
})

test("a workout deleted elsewhere leaves the page", async ({ page }) => {
  await openMyWorkouts(page)
  const { id } = await addWorkout(page, { name: "Bras", tasks: [CURL] })
  await page.goto(`/me/workouts?copy=${id}`)
  await page.getByLabel("Nom").fill("Copie")
  await callApi(page, "DELETE", `/workouts/${id}`)
  await comeBack(page)
  await expect(card(page, "Bras")).toHaveCount(0)
  // A copy does not need its model.
  await expect(page.getByLabel("Nom")).toHaveValue("Copie")
  await button(page, "Créer la séance").click()
  await expect(card(page, "Copie")).toBeVisible()

  await page.goto(`/me/workouts?workout=${id}`)
  await expect(card(page, "Copie")).toBeVisible()
  await expect(page.getByRole("dialog")).toHaveCount(0)
})

test("a visitor reads the workouts, and changes nothing", async ({
  page,
  browser,
}) => {
  await openMyWorkouts(page)
  await addWorkout(page, { name: "Bras", tasks: [CURL, PLANK] })
  const { id } = await callApi<{ id: string }>(page, "GET", "/users/me")

  const context = await browser.newContext({ locale: "fr-FR" })
  const visitor = await context.newPage()
  await visitor.goto(`http://localhost:3000/users/${id}`)
  await expect(countedTab(visitor)).toBeVisible()
  await tab(visitor, "Séances").click()
  await expect(visitor).toHaveURL(`http://localhost:3000/users/${id}/workouts`)
  await card(visitor, "Bras").click()
  await expect(sheet(visitor, "Bras")).toContainText("2 tâches")
  await expect(
    sheet(visitor, "Bras").getByRole("button", { name: "Supprimer" })
  ).toHaveCount(0)
  await expect(link(visitor, "Modifier")).toHaveCount(0)
  await expect(link(visitor, "Dupliquer")).toHaveCount(0)
  await context.close()
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test("a task fits, and its fields are not zoomed", async ({ page }) => {
    await openMyProfile(page)
    const { id } = await addWorkout(page, { name: "Bras", tasks: [CURL] })
    await page.goto(`/me/workouts?edit=${id}`)
    await waitForOpening(page)
    await button(page, "Modifier Curl").click()
    const weight = page.getByLabel("Poids, Série 1")
    await expect(weight).toHaveCSS("font-size", "16px")
    expect(
      await task(page).evaluate(
        (dialog) => dialog.scrollWidth - dialog.clientWidth
      )
    ).toBe(0)

    // A figure is never cut: « 101, » would be another weight.
    const rest = page.getByLabel("Repos en secondes, Série 1")
    await rest.fill("180")
    for (const [width, value] of [
      [390, "101,25"],
      [375, "62,5"],
      [360, "101,25"],
      [320, "101,25"],
    ] as const) {
      await page.setViewportSize({ width, height: 740 })
      await weight.fill(value)
      for (const field of [weight, rest]) {
        expect(
          await field.evaluate(
            (input) => input.scrollWidth - input.clientWidth
          ),
          `${width}px`
        ).toBe(0)
      }
    }
  })

  test("a double tap keeps a task, and does not save the workout", async ({
    page,
  }) => {
    await openMyWorkouts(page)
    await page.goto("/me/workouts?add")
    await page.getByLabel("Nom").fill("Bras")
    await chooseMethod(page, "Classique")
    await page.getByLabel("Exercice", { exact: true }).fill("Curl")
    await waitForOpening(page)
    const box = (await button(page, "Ajouter à la séance").boundingBox())!
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
    await page.touchscreen.tap(x, y)
    await page.touchscreen.tap(x, y)
    await expect(button(page, "Modifier Curl")).toBeVisible()
    const save = (await button(page, "Créer la séance").boundingBox())!
    expect(y).toBeGreaterThan(save.y)
    // Long enough for the form to close, if it was sent.
    await page.waitForTimeout(500)
    await expect(form(page)).toBeVisible()
    expect(await listMine(page)).toHaveLength(0)

    await button(page, "Créer la séance").tap()
    await expect(toast(page, "Séance créée")).toBeVisible()
  })

  test("a long word never makes a workout scroll sideways", async ({
    page,
  }) => {
    await openMyProfile(page)
    const { id } = await addWorkout(page, { name: "Bras", tasks: [CURL] })
    await addDay(page, {
      kind: "training",
      name: "a".repeat(100),
      workout: { time: "18:00", workout_id: id },
    })
    await page.goto(`/me/workouts?workout=${id}`)
    const excess = (dialog: Element) =>
      Math.max(
        ...[dialog, ...dialog.querySelectorAll("*")]
          .filter((part) => getComputedStyle(part).overflowX === "auto")
          .map((part) => part.scrollWidth - part.clientWidth)
      )
    await expect(sheet(page, "Bras")).toContainText("Dans 1 journée")
    expect(await sheet(page, "Bras").evaluate(excess)).toBeLessThanOrEqual(0)
    await button(page, "Supprimer").tap()
    await expect(question(page)).toContainText("aaaa")
    expect(await question(page).evaluate(excess)).toBeLessThanOrEqual(0)
  })

  test("a circuit has twenty exercises at most", async ({ page }) => {
    await openMyWorkouts(page)
    await page.goto("/me/workouts?add")
    await chooseMethod(page, "Circuit")
    const add = button(page, "Ajouter un exercice")
    await add.focus()
    const names = page.getByLabel(/^Nom de l'exercice/)
    for (let count = 4; count <= 20; count++) {
      await page.keyboard.press("Enter")
      await expect(names).toHaveCount(count)
    }
    // The last one does not take the focus away.
    await expect(add).toBeDisabled()
    await expect(add).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(names).toHaveCount(20)

    // What sums it up leaves room for the fields.
    for (const name of await names.all()) await name.fill("Exercice ".repeat(9))
    await expect(button(page, "Ajouter à la séance")).toBeInViewport()
  })
})

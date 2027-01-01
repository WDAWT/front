import { expect, test, type Page } from "@playwright/test"

import {
  callApi,
  dayInParis,
  inFrench,
  otherYear,
  waitForOpening,
} from "./helpers.ts"
import {
  addDay,
  addLog,
  addMeal,
  addWorkout,
  button,
  card,
  findFood,
  link,
  openMyProfile,
  question,
  toast,
  type Workout,
  type WorkoutLog,
} from "./my-page.ts"

test.use({ locale: "fr-FR" })

const PUSH = {
  name: "Push",
  tasks: [
    {
      method: "top_set",
      exercises: [
        {
          name: "Développé couché",
          muscle: "chest",
          sets: [
            { weight_kg: 60, reps: 5, rest_seconds: 180 },
            { weight_kg: 50, reps: 8, rest_seconds: 120 },
            { weight_kg: 50, reps: 8, rest_seconds: 120 },
          ],
        },
      ],
    },
    {
      method: "classic",
      exercises: [
        {
          name: "Développé militaire",
          muscle: "shoulders",
          sets: [
            { weight_kg: 27.5, reps: 8, reps_max: 12, rest_seconds: 90 },
            { weight_kg: 27.5, reps: 8, reps_max: 12, rest_seconds: 90 },
          ],
        },
      ],
    },
  ],
}

const HISTORY = "/me/progress/history"

const form = (page: Page) =>
  page.getByRole("dialog", { name: /^(Valider|Modifier) Push/ })
const done = (page: Page) => page.getByRole("dialog", { name: /^Push/ })
const weight = (page: Page, set: string, exercise = "Développé couché") =>
  form(page).getByLabel(`Poids, ${exercise}, ${set}`)
const reps = (page: Page, set: string, exercise = "Développé couché") =>
  form(page).getByLabel(`Répétitions, ${exercise}, ${set}`)
const line = (page: Page, day: string) =>
  page
    .getByRole("main")
    .getByRole("listitem")
    .filter({ hasText: near(day) })

/**
 * « 24 décembre », with its year when it is another one, « 24 déc. » in a form, and « jeu. 24 déc. »
 * in the history.
 */
const close = (day: string) =>
  inFrench(day, { day: "numeric", month: "long", year: otherYear(day) })
const short = (day: string) => inFrench(day, { day: "numeric", month: "short" })
const near = (day: string) =>
  inFrench(day, { weekday: "short", day: "numeric", month: "short" })

const myLogs = (page: Page) =>
  callApi<{ items: WorkoutLog[]; total: number }>(
    page,
    "GET",
    "/users/me/workout-logs"
  )

/** A new member with this workout, on the page of their workouts. */
async function openPush(page: Page) {
  await openMyProfile(page)
  const workout = await addWorkout(page, PUSH)
  await page.goto("/me/workouts")
  await expect(card(page, "Push")).toBeVisible()
  return workout
}

test("a workout is validated with what was really done", async ({ page }) => {
  const workout = await openPush(page)
  await card(page, "Push").click()
  await expect(done(page)).toContainText("Pas encore validée.")
  await link(page, "Valider la séance").click()
  await waitForOpening(page)
  await expect(page).toHaveURL(`/me/workouts?validate=${workout.id}`)
  await expect(form(page).getByLabel("Jour")).toHaveValue(dayInParis())
  await expect(form(page)).toContainText("Première fois avec cet exercice.")
  await expect(weight(page, "Top set")).toHaveValue("60")
  // The least of the range, which stays beside it.
  await expect(reps(page, "Série 1", "Développé militaire")).toHaveValue("8")
  await expect(form(page)).toContainText("prévu 27,5 kg × 8-12")

  // The first back-off set fills the next one.
  await weight(page, "Back-off 1").fill("52,5")
  await expect(weight(page, "Back-off 2")).toHaveValue("52,5")
  await expect(weight(page, "Top set")).toHaveValue("60")

  await reps(page, "Série 1", "Développé militaire").fill("8-10")
  await reps(page, "Série 2", "Développé militaire").fill("9")
  await button(page, "Valider la séance").click()
  await expect(form(page).getByRole("alert")).toBeVisible()
  await expect(reps(page, "Série 1", "Développé militaire")).toBeFocused()
  await reps(page, "Série 1", "Développé militaire").fill("10")
  await expect(form(page).getByRole("alert")).toHaveCount(0)

  // One more, and one that was not done.
  await form(page)
    .getByRole("button", { name: "Ajouter une série back-off" })
    .click()
  await expect(weight(page, "Back-off 3")).toHaveValue("52,5")
  await button(page, "Retirer Développé militaire, Série 2").click()
  await expect(form(page)).toContainText("5 séries")
  await button(page, "Valider la séance").click()

  await expect(done(page).getByRole("status")).toHaveText("Séance validée")
  await expect(page).toHaveURL(/\/me\/workouts\?log=[\w-]+$/)
  await expect(done(page).getByRole("row", { name: /^Top set/ })).toContainText(
    "60 kg"
  )
  // Nothing to beat the first time.
  await expect(done(page)).not.toContainText("record")
  await expect(link(page, "Voir ma progression")).toBeVisible()
  const [log] = (await myLogs(page)).items
  expect(log).toMatchObject({
    done_on: dayInParis(),
    set_count: 5,
    tasks: [
      {
        exercises: [
          {
            sets: [
              { weight_kg: 60, reps: 5 },
              { weight_kg: 52.5, reps: 8 },
              { weight_kg: 52.5, reps: 8 },
              { weight_kg: 52.5, reps: 8 },
            ],
          },
        ],
      },
      { exercises: [{ sets: [{ weight_kg: 27.5, reps: 10 }] }] },
    ],
  })

  // The programme is the same.
  await page.keyboard.press("Escape")
  await expect(page).toHaveURL("/me/workouts")
  const [same] = await callApi<Workout[]>(page, "GET", "/users/me/workouts")
  expect(same.tasks).toEqual(workout.tasks)

  // Its sheet knows it, and shows it above.
  await card(page, "Push").click()
  await expect(done(page)).toContainText("Validée aujourd'hui.")
  await expect(link(page, "La valider encore")).toBeVisible()
  await link(page, "Voir").click()
  await expect(page).toHaveURL(
    `/me/workouts?workout=${workout.id}&log=${log.id}`
  )
  // It says it only once.
  await expect(done(page).getByRole("status")).toHaveCount(0)
  await button(page, "Revenir à Push").click()
  await expect(link(page, "La valider encore")).toBeVisible()
  await expect(link(page, "Voir")).toBeFocused()
})

test("the fields start from the last time before the day that is chosen", async ({
  page,
}) => {
  const workout = await openPush(page)
  await addLog(page, workout, dayInParis(14), 40)
  await addLog(page, workout, dayInParis(7), 45)
  await page.reload()
  await card(page, "Push").click()
  await expect(done(page)).toContainText(
    `Dernière fois le ${close(dayInParis(7))}.`
  )
  await link(page, "Valider la séance").click()
  await waitForOpening(page)
  await expect(form(page)).toContainText(
    `Dernière fois, le ${short(dayInParis(7))} : 45 kg × 5, 45 kg × 8`
  )
  await expect(weight(page, "Top set")).toHaveValue("45")

  // Another day has another last time, as long as nothing is typed.
  await form(page).getByLabel("Jour").fill(dayInParis(10))
  await expect(weight(page, "Top set")).toHaveValue("40")
  await weight(page, "Top set").fill("46")
  await form(page).getByLabel("Jour").fill(dayInParis(1))
  await expect(form(page)).toContainText(
    `Dernière fois, le ${short(dayInParis(7))}`
  )
  await expect(weight(page, "Top set")).toHaveValue("46")

  // A day to come is refused.
  await form(page).getByLabel("Jour").fill(dayInParis(-1))
  await button(page, "Valider la séance").click()
  await expect(form(page).getByLabel("Jour")).toHaveAccessibleDescription(/.+/)
  await form(page).getByLabel("Jour").fill(dayInParis(1))
  await button(page, "Valider la séance").click()
  await expect(done(page).getByRole("status")).toHaveText("Séance validée")
  await expect(done(page)).toContainText("Un record ce jour-là")
  // What was done at the same place the time before.
  await expect(done(page).getByRole("row", { name: /^Top set/ })).toContainText(
    "45 kg × 5"
  )
})

test("typing in a set never changes the ones that were different", async ({
  page,
}) => {
  await openMyProfile(page)
  const set = (weight_kg: number | null) => ({
    weight_kg,
    reps: 8,
    rest_seconds: 90,
  })
  const pull = (name: string, ...sets: object[]) => ({
    method: "classic",
    exercises: [{ name, sets }],
  })
  const workout = await addWorkout(page, {
    ...PUSH,
    tasks: [
      pull("Rowing", set(60), set(62), set(62)),
      pull("Tractions", set(10), set(null), set(null)),
    ],
  })
  await page.goto(`/me/workouts?validate=${workout.id}`)
  // « 62 » is only on the way to « 62,5 », and an empty field to « 12,5 ».
  await weight(page, "Série 1", "Rowing").fill("")
  await weight(page, "Série 1", "Rowing").pressSequentially("62,5")
  await expect(weight(page, "Série 2", "Rowing")).toHaveValue("62")
  await weight(page, "Série 1", "Tractions").fill("")
  await weight(page, "Série 1", "Tractions").pressSequentially("12,5")
  await expect(weight(page, "Série 1", "Tractions")).toHaveValue("12,5")
  await expect(weight(page, "Série 2", "Tractions")).toHaveValue("")
  await expect(weight(page, "Série 3", "Tractions")).toHaveValue("")
})

test("without its top set, a task is a classic one", async ({ page }) => {
  await openPush(page)
  await card(page, "Push").click()
  await link(page, "Valider la séance").click()
  await waitForOpening(page)
  await button(page, "Retirer Développé couché, Top set").click()
  await expect(form(page)).not.toContainText("Top set")
  await expect(weight(page, "Série 1")).toHaveValue("50")
  const first = page.getByLabel("Poids, Développé couché, Série 1")
  await expect(
    form(page).getByRole("listitem").filter({ has: first }).last()
  ).toContainText(/prévu 50\skg\s×\s8/)
  await button(page, "Valider la séance").click()
  await expect(done(page).getByRole("status")).toHaveText("Séance validée")
  const [log] = (await myLogs(page)).items
  expect(log.tasks[0]).toMatchObject({
    method: "classic",
    exercises: [{ sets: [{ weight_kg: 50 }, { weight_kg: 50 }] }],
  })
})

test("a second click while the form closes changes nothing", async ({
  page,
}) => {
  await openPush(page)
  await card(page, "Push").click()
  await link(page, "Valider la séance").click()
  await waitForOpening(page)
  await button(page, "Valider la séance").evaluate((button: HTMLElement) => {
    const timer = setInterval(() => {
      if (button.isConnected) button.click()
      else clearInterval(timer)
    }, 5)
  })
  await expect(done(page).getByRole("status")).toHaveText("Séance validée")
  expect((await myLogs(page)).total).toBe(1)
})

test("nothing typed is lost without a question", async ({ page }) => {
  const workout = await openPush(page)
  await card(page, "Push").click()
  await link(page, "Valider la séance").click()
  await waitForOpening(page)
  await weight(page, "Top set").fill("70")
  await page.goBack()
  await expect(button(page, "Rester")).toBeVisible()
  await button(page, "Rester").click()
  await expect(weight(page, "Top set")).toHaveValue("70")

  // « Annuler » goes back to the sheet under it.
  await button(page, "Annuler").click()
  await button(page, "Quitter").click()
  await expect(page).toHaveURL(`/me/workouts?workout=${workout.id}`)
  await expect(link(page, "Valider la séance")).toBeVisible()
  expect((await myLogs(page)).total).toBe(0)
})

test("the history holds everything that was validated", async ({ page }) => {
  const workout = await openPush(page)
  const legs = await addWorkout(page, {
    ...PUSH,
    name: "Jambes",
    tasks: [
      {
        ...PUSH.tasks[1],
        exercises: [{ name: "Squat", sets: PUSH.tasks[1].exercises[0].sets }],
      },
    ],
  })
  for (let week = 1; week <= 15; week++) {
    await addLog(page, workout, dayInParis(7 * week), 60 - week)
  }
  await addLog(page, legs, dayInParis(2))

  await page.goto(HISTORY)
  await expect(
    page.getByRole("navigation", { name: "Rubriques de la page" })
  ).toContainText("Historique 16")
  const lines = page
    .getByRole("main")
    .getByRole("listitem")
    .filter({
      has: page.getByText(/^\d+\sséries$/),
    })
  await expect(lines).toHaveCount(14)
  // Without a muscle, its exercises.
  await expect(line(page, dayInParis(2))).toContainText("JambesSquat")
  await expect(line(page, dayInParis(7))).toContainText(
    "Pectoraux 3, épaules 2"
  )
  await button(page, "Voir les séances plus anciennes").click()
  await expect(lines).toHaveCount(16)
  await expect(button(page, "Voir les séances plus anciennes")).toHaveCount(0)

  await page.getByLabel("Séance", { exact: true }).selectOption("Jambes")
  await expect(lines).toHaveCount(1)
  // The number of the tab is the one of all of them.
  await expect(
    page.getByRole("navigation", { name: "Rubriques de la page" })
  ).toContainText("Historique 16")
  await page.getByLabel("Séance", { exact: true }).selectOption("Push")
  await expect(lines).toHaveCount(14)

  // The filter is still there after what opens above.
  await line(page, dayInParis(7)).getByRole("link").click()
  await expect(done(page)).toContainText("ce jour-là")
  await button(page, "Fermer").click()
  await expect(page).toHaveURL(HISTORY)
  await expect(page.getByLabel("Séance", { exact: true })).toHaveValue("Push")
})

test("a validated workout is corrected, then deleted", async ({ page }) => {
  const workout = await openPush(page)
  await addLog(page, workout, dayInParis(3))
  await page.goto(HISTORY)
  await line(page, dayInParis(3)).getByRole("link").click()
  await link(page, "Modifier").click()
  await waitForOpening(page)
  await expect(page).toHaveURL(/\/me\/progress\/history\?edit=/)
  await weight(page, "Top set").fill("65")
  await form(page).getByLabel("Jour").fill(dayInParis(4))
  await button(page, "Enregistrer").click()

  // Its sheet comes back, up to date.
  await expect(done(page).getByRole("status")).toHaveText(
    "Modifications enregistrées"
  )
  await expect(page).toHaveURL(/history\?log=/)
  await expect(done(page).getByRole("row", { name: /^Top set/ })).toContainText(
    "65 kg"
  )
  await expect(
    done(page).getByText(
      inFrench(dayInParis(4), {
        weekday: "long",
        day: "numeric",
        month: "long",
      }),
      { exact: false }
    )
  ).toBeVisible()

  await button(page, "Supprimer").click()
  await expect(question(page)).toContainText("Supprimer Push du")
  await question(page).getByRole("button", { name: "Annuler" }).click()
  await expect(done(page)).toBeVisible()
  await button(page, "Supprimer").click()
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(toast(page, "Séance supprimée de l'historique")).toBeVisible()
  await expect(page).toHaveURL(HISTORY)
  await expect(
    page.getByRole("heading", { name: "Valide ta première séance" })
  ).toBeVisible()
  await page.getByRole("link", { name: "Voir mes séances" }).click()
  await expect(page).toHaveURL("/me/workouts")
})

test("the history outlives the workout", async ({ page }) => {
  const workout = await openPush(page)
  await addLog(page, workout, dayInParis(3))
  await page.reload()
  await card(page, "Push").click()
  await expect(done(page)).toContainText("Dernière fois")
  await button(page, "Supprimer").click()
  await expect(question(page)).toContainText(
    "Ses exercices, ton historique et tes courbes restent."
  )
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(toast(page, "Séance supprimée")).toBeVisible()

  await page.goto(HISTORY)
  await line(page, dayInParis(3)).getByRole("link").click()
  await link(page, "Modifier").click()
  await waitForOpening(page)
  // Nothing was planned any more.
  await expect(form(page)).not.toContainText("prévu")
  await reps(page, "Top set").fill("6")
  await button(page, "Enregistrer").click()
  await expect(done(page).getByRole("status")).toHaveText(
    "Modifications enregistrées"
  )
  expect((await myLogs(page)).items[0]).toMatchObject({
    workout_id: null,
    workout_name: "Push",
  })
})

test.describe("from the home page", () => {
  /** With a day that holds this workout. */
  async function openHome(page: Page) {
    const workout = await openPush(page)
    await addDay(page, {
      name: "Jour ON",
      kind: "training",
      workout: { workout_id: workout.id, time: "18:00" },
      meals: [],
    })
    await page.goto("/")
    await expect(page.getByRole("heading", { name: "Ma séance" })).toBeVisible()
    return workout
  }

  test("the workout of the day is validated", async ({ page }) => {
    await openHome(page)
    await expect(page.getByRole("main")).toContainText("Pas encore validée")
    await page
      .getByRole("main")
      .getByRole("link", { name: "Valider la séance" })
      .click()
    await waitForOpening(page)
    // Without a change, closing it goes back.
    await button(page, "Annuler").click()
    await expect(page).toHaveURL("/")

    await page
      .getByRole("main")
      .getByRole("link", { name: "Valider la séance" })
      .click()
    await waitForOpening(page)
    await button(page, "Valider la séance").click()
    await expect(done(page).getByRole("status")).toHaveText("Séance validée")
    // My workouts are there now.
    await button(page, "Fermer").click()
    await expect(page).toHaveURL("/me/workouts")

    await page.goto("/")
    const today = page
      .getByRole("main")
      .getByRole("link", { name: /Validée, / })
    await expect(today).toContainText("Validée, 5 séries")
    await today.click()
    await expect(done(page)).toBeVisible()
    await button(page, "Fermer").click()
    await expect(page).toHaveURL("/")
  })

  test("it is not there without a workout", async ({ page }) => {
    const workout = await openHome(page)
    await callApi(page, "DELETE", `/workouts/${workout.id}`)
    await page.reload()
    await expect(
      page.getByRole("heading", { name: "Ma journée" })
    ).toBeVisible()
    await expect(page.getByRole("heading", { name: "Ma séance" })).toHaveCount(
      0
    )
  })
})

test("a meal and the workout of a day are changed from there", async ({
  page,
}) => {
  const workout = await openPush(page)
  const food = await findFood(page, "riz")
  const meal = await addMeal(page, {
    name: "Bol de riz",
    foods: [{ food_id: food.id, quantity: 100 }],
  })
  const day = await addDay(page, {
    name: "Jour ON",
    kind: "diet_and_training",
    workout: { workout_id: workout.id, time: "18:00" },
    meals: [{ meal_id: meal.id, time: "12:00" }],
  })
  await page.goto(`/me/days?day=${day.id}`)
  const ofDay = page.getByRole("dialog", { name: /^Jour ON/ })
  await ofDay.getByRole("link", { name: /Push/ }).click()
  await link(page, "Valider la séance").click()
  await waitForOpening(page)
  await button(page, "Annuler").click()
  await expect(page).toHaveURL(`/me/days?day=${day.id}&workout=${workout.id}`)
  await button(page, "Revenir à Jour ON").click()

  await ofDay.getByRole("link", { name: /Bol de riz/ }).click()
  await page
    .getByRole("dialog", { name: "Bol de riz" })
    .getByRole("link", { name: "Modifier" })
    .click()
  await waitForOpening(page)
  await expect(page).toHaveURL(`/me/meals?edit=${meal.id}`)
  await page.goBack()
  await expect(link(page, "Dupliquer")).toBeVisible()

  // The day stays, without what was deleted.
  await button(page, "Supprimer").click()
  await expect(question(page)).toContainText("Supprimer Bol de riz")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await expect(toast(page, "Repas supprimé")).toBeVisible()
  await expect(ofDay).toBeVisible()
  await expect(ofDay).not.toContainText("Bol de riz")
  await expect(page).toHaveURL(`/me/days?day=${day.id}`)
})

test("nobody else opens it", async ({ page, browser }) => {
  const workout = await openPush(page)
  const log = await addLog(page, workout)
  const other = await (await browser.newContext({ locale: "fr-FR" })).newPage()
  await openMyProfile(other)
  await other.goto(`${HISTORY}?log=${log.id}`)
  await expect(
    other.getByRole("heading", { name: "Valide ta première séance" })
  ).toBeVisible()
  await expect(other.getByRole("dialog")).toHaveCount(0)
  await other.context().close()
})

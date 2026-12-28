import { expect, test, type Page } from "@playwright/test"

import {
  API,
  buy,
  callApi,
  dayInParis,
  logOut,
  members,
  menu,
  signUp,
  waitForOpening,
} from "./helpers.ts"
import {
  addDay,
  addFood,
  addMeal,
  addWorkout,
  button,
  card,
  openMyProfile,
  question,
  sheet,
  tab,
  toast,
} from "./my-page.ts"

test.use({ locale: "fr-FR", timezoneId: "Europe/Paris" })

const myDay = (page: Page) =>
  page.getByRole("main").getByRole("region", { name: "Ma journée" })
/** The panel « Santé ». */
const health = (page: Page) =>
  page
    .locator("[data-slot=card]")
    .filter({ has: page.getByRole("heading", { name: "Santé", exact: true }) })
const menuItem = (page: Page, name: string) =>
  page.getByRole("menuitem", { name })

/** A new member who has two days: the first one with three meals, the other with one. */
async function openMyHome(page: Page) {
  const [zinc] = await openMyProfile(page, { name: "Zinc" })
  const { id } = await addFood(page, {})
  const [morning, noon] = [
    await addMeal(page, {
      name: "Petit déjeuner",
      foods: [{ food_id: id, quantity: 200 }],
    }),
    await addMeal(page, {
      name: "Déjeuner",
      foods: [{ food_id: id, quantity: 500 }],
      supplements: [{ supplement_id: zinc.id, quantity: 2 }],
    }),
  ]
  const [training] = [
    await addDay(page, {
      name: "Journée ON",
      meals: [
        { time: "08:00", meal_id: morning.id },
        { time: "12:30", meal_id: noon.id },
        { time: "20:00", meal_id: morning.id },
      ],
    }),
    await addDay(page, {
      name: "Repos",
      meals: [{ time: "12:30", meal_id: noon.id }],
    }),
  ]
  return { zinc, noon, training }
}

const ARMS = {
  name: "Bras",
  tasks: [
    {
      method: "superset",
      rounds: 3,
      rest_seconds: 60,
      exercises: ["Curl", "Dips"].map((name) => ({
        name,
        sets: [{ weight_kg: 12, reps: 10 }],
      })),
    },
  ],
}

test("a new member composes a first day, starting from the home page", async ({
  page,
}) => {
  await page.goto("/register")
  await signUp(page)
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ma journée")
  await expect(myDay(page)).toContainText("Compose ta première journée")

  await myDay(page).getByRole("link", { name: "Créer un repas" }).click()
  await page.getByLabel("Nom").fill("Riz au poulet")
  for (const [search, name] of [
    ["riz blanc cuit", /^Riz blanc, cuit, sans sel/],
    ["poulet filet", /^Poulet, filet/],
  ] as const) {
    await page.getByRole("combobox", { name: "Aliments" }).fill(search)
    await page.getByRole("option", { name }).first().click()
  }
  await button(page, "Créer le repas").click()
  await expect(card(page, "Riz au poulet")).toContainText("kcal")

  // One step more: a day.
  await page.getByRole("link", { name: "Accueil", exact: true }).click()
  await myDay(page).getByRole("link", { name: "Créer une journée" }).click()
  await page.getByLabel("Nom").fill("Journée type")
  await button(page, "Ajouter un repas").click()
  await button(page, "Créer la journée").click()
  await expect(toast(page, "Journée créée")).toBeVisible()

  await page.getByRole("link", { name: "Accueil", exact: true }).click()
  await expect(myDay(page)).toContainText("Riz au poulet")
  await expect(myDay(page)).toContainText("Riz blanc, poulet")
  // A single day leaves no choice.
  await expect(myDay(page).getByRole("radio")).toHaveCount(0)
})

test("the home page says what comes next, and shows each day", async ({
  page,
}) => {
  const { noon, training } = await openMyHome(page)
  await page.clock.setFixedTime(new Date("2026-12-24T14:30:00+01:00"))
  await page.goto("/")

  const main = page.getByRole("main")
  await expect(main).toContainText("Jeudi 24 décembre")
  const next = myDay(page).getByRole("listitem").filter({ hasText: "Prochain" })
  await expect(next).toHaveCount(1)
  await expect(next).toContainText("20:00")
  await expect(main).toContainText("558 kcal")

  // Everything has been eaten.
  await page.clock.setFixedTime(new Date("2026-12-24T22:00:00+01:00"))
  await page.reload()
  await expect(myDay(page)).toContainText("20:00")
  await expect(next).toHaveCount(0)

  await myDay(page).getByRole("radio", { name: "Repos" }).click()
  await expect(main).toContainText("310 kcal")
  await expect(myDay(page)).toContainText(/Zinc\s?2\sgélules/)
  await myDay(page).getByRole("link", { name: "Déjeuner" }).click()
  await expect(page).toHaveURL(`/me/meals?meal=${noon.id}`)
  await expect(sheet(page, "Déjeuner")).toBeVisible()

  // The next visit starts with the first day again.
  await page.goto("/")
  await expect(
    myDay(page).getByRole("radio", { name: "Journée ON" })
  ).toBeChecked()
  await myDay(page).getByRole("link", { name: "Modifier" }).click()
  await expect(page).toHaveURL(`/me/days?edit=${training.id}`)
  await expect(page.getByLabel("Nom")).toHaveValue("Journée ON")
})

test("what runs out is on the home page, and leads to its stock", async ({
  page,
}) => {
  const [zinc, iron] = await openMyProfile(
    page,
    { name: "Zinc" },
    { name: "Fer" }
  )
  await buy(page, zinc.id, 6)
  await buy(page, iron.id, 500)
  await page.goto("/")

  await expect(page.getByRole("heading", { name: "À racheter" })).toBeVisible()
  const links = page.getByRole("main").getByRole("link")
  await expect(links.filter({ hasText: /^Fer/ })).toHaveCount(0)
  await links.filter({ hasText: /^Zinc/ }).click()
  await expect(page).toHaveURL(`/me?supplement=${zinc.id}&tab=stock`)
  await expect(sheet(page)).toBeVisible()
})

test("the health entry of today is filled in from the home page", async ({
  page,
}) => {
  await page.goto("/register")
  await signUp(page)
  await page.goto("/")
  await expect(health(page)).toContainText("Note ton sommeil")
  await expect(health(page).getByRole("link")).toHaveText([
    "Remplir ma première fiche",
  ])

  await test.step("only the last days leave it to fill in", async () => {
    await callApi(page, "POST", "/health-entries", {
      period: "day",
      starts_on: dayInParis(1),
      fatigue_level: 9,
    })
    await page.reload()
    await expect(health(page)).toContainText(
      "Ta fiche d'aujourd'hui n'est pas remplie."
    )
    await expect(health(page).getByRole("link")).toHaveText([
      "Mes fiches",
      "Remplir ma fiche",
    ])
  })

  await test.step("fills it in", async () => {
    await health(page).getByRole("link", { name: "Remplir ma fiche" }).click()
    await expect(page).toHaveURL("/me/health?add")
    await page.getByLabel("Heures").fill("7")
    await button(page, "Enregistrer").click()
    await expect(page).toHaveURL("/me/health")
    await page.getByRole("link", { name: "Accueil", exact: true }).click()
    await expect(health(page)).toContainText(/7\sh de sommeil/)
    await expect(health(page)).toContainText("Pas de réponse")
  })

  await test.step("reads it", async () => {
    await health(page)
      .getByRole("link", { name: /de sommeil/ })
      .click()
    await expect(page).toHaveURL(/\/me\/health\?entry=/)
    await expect(page.getByText("Fiche quotidienne")).toBeVisible()
  })

  await test.step("an entry a week starts again", async () => {
    await callApi(page, "PATCH", "/users/me", { health_frequency: "weekly" })
    await page.goto("/")
    await expect(health(page)).toContainText(
      "Ta fiche de cette semaine n'est pas remplie."
    )
    await health(page).getByRole("link", { name: "Mes fiches" }).click()
    await expect(page).toHaveURL("/me/health")
    await expect(tab(page, "Santé")).toHaveAccessibleName(/^Santé\s2$/)
  })
})

test("the latest days are those of the others", async ({ page }) => {
  const { training } = await openMyHome(page)
  const { id, username } = await callApi<{ id: string; username: string }>(
    page,
    "GET",
    "/users/me"
  )
  // Other tests write days at the same time: only the ones of this member are looked at.
  await page.route(`${API}/diet-days?*`, async (route) => {
    const url = new URL(route.request().url())
    url.searchParams.set("limit", "50")
    const response = await route.fetch({ url: url.href })
    const days = (await response.json()) as { owner: { id: string } }[]
    await route.fulfill({
      response,
      json: days.filter(({ owner }) => owner.id === id).slice(0, 3),
    })
  })
  const latest = page
    .getByRole("main")
    .getByRole("link")
    .filter({ hasText: `${username}, aujourd'hui` })
  await page.goto("/")
  await expect(members(page)).toBeVisible()
  await expect(myDay(page)).toContainText("Journée ON")
  await expect(latest).toHaveCount(0)

  await logOut(page)
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Dernières journées"
  )
  await expect(myDay(page)).toHaveCount(0)
  // The newest first.
  await expect(latest).toContainText(["Repos", "Journée ON"])
  await latest.last().click()
  await expect(page).toHaveURL(`/users/${id}/days?day=${training.id}`)
  await expect(sheet(page, "Journée ON")).toContainText("558 kcal")
  // A request may still be on its way: it must not outlive the test.
  await page.unrouteAll({ behavior: "wait" })
})

test("« Créer » opens each form, with the keyboard too", async ({ page }) => {
  await openMyHome(page)
  for (const [name, address, title] of [
    ["Un repas", "/me/meals", "Créer un repas"],
    ["Une séance", "/me/workouts", "Créer une séance"],
    ["Une journée", "/me/days", "Créer une journée"],
    ["Un complément", "/me", "Ajouter un complément"],
    ["Ma fiche Santé", "/me/health", "Remplir ma fiche Santé"],
  ]) {
    await page.goto("/")
    await button(page, "Créer").focus()
    await page.keyboard.press("Enter")
    await expect(menuItem(page, "Un repas")).toBeFocused()
    await expect(async () => {
      if (!(await menuItem(page, name).evaluate(isFocused))) {
        await page.keyboard.press("ArrowDown")
      }
      expect(await menuItem(page, name).evaluate(isFocused)).toBe(true)
    }).toPass()
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(`${address}?add`)
    await expect(page.getByRole("dialog", { name: title })).toBeVisible()
    await waitForOpening(page)
    await page.keyboard.press("Escape")
    await expect(page).toHaveURL("/")
  }
})

const isFocused = (element: Element) => element === document.activeElement

test("the first step waits to know whether you have meals", async ({
  page,
}) => {
  await openMyProfile(page)
  const { id } = await addFood(page, {})
  await addMeal(page, { name: "Skyr", foods: [{ food_id: id, quantity: 100 }] })
  let answer = () => {}
  const isReady = new Promise<void>((resolve) => (answer = resolve))
  await page.route(`${API}/users/me`, async (route) => {
    await isReady
    await route.continue()
  })
  const days = page.waitForResponse(`${API}/users/me/diet-days`)
  await page.goto("/")
  await days
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ma journée")
  await expect(myDay(page).getByRole("link")).toHaveCount(0)

  answer()
  await expect(
    myDay(page).getByRole("link", { name: "Créer une journée" })
  ).toBeVisible()
})

test("a member who only has workouts starts with a day", async ({ page }) => {
  await openMyProfile(page)
  await page.goto("/")
  await expect(
    myDay(page).getByRole("link", { name: "Créer un repas" })
  ).toBeVisible()
  await myDay(page).getByRole("link", { name: "Créer une séance" }).click()
  await expect(page).toHaveURL("/me/workouts?add")

  await addWorkout(page, ARMS)
  // Nobody is asked to create what they already have.
  await page.route(`${API}/users/me/workouts`, (route) => route.abort())
  await page.goto("/")
  await expect(myDay(page).getByRole("alert")).toBeVisible()
  await expect(myDay(page).getByRole("link")).toHaveCount(0)
  await page.unroute(`${API}/users/me/workouts`)
  await button(page, "Réessayer").click()
  await myDay(page).getByRole("link", { name: "Créer une journée" }).click()
  await expect(page).toHaveURL("/me/days?add")
  await expect(
    page.getByRole("radio", { name: "Entraînement Séance seulement" })
  ).toBeChecked()
})

test("the workout of a day has its place on the home page", async ({
  page,
}) => {
  const { noon } = await openMyHome(page)
  const workout = await addWorkout(page, ARMS)
  const { id } = await addDay(page, {
    kind: "diet_and_training",
    name: "Lundi",
    meals: [
      { time: "12:30", meal_id: noon.id },
      { time: "20:00", meal_id: noon.id },
    ],
    workout: { time: "18:30", workout_id: workout.id },
  })
  await addDay(page, {
    kind: "training",
    name: "Samedi",
    meals: [],
    workout: { time: "10:00", workout_id: workout.id },
  })
  await page.clock.setFixedTime(new Date("2026-12-24T14:30:00+01:00"))
  await page.goto("/")
  const main = page.getByRole("main")

  await myDay(page).getByRole("radio", { name: "Lundi" }).click()
  const next = myDay(page).getByRole("listitem").filter({ hasText: "Prochain" })
  await expect(next).toContainText("18:30Bras")
  await expect(next).toContainText("Curl, dips")
  await expect(next).toContainText("Entraînement1 tâche")
  await expect(main).toContainText("Total de la journée")

  // Its tasks are there when there is nothing to eat.
  await myDay(page).getByRole("radio", { name: "Samedi" }).click()
  await expect(myDay(page)).toContainText("Curl + Dips")
  await expect(myDay(page)).toContainText("Superset")
  await expect(main).not.toContainText("Total de la journée")

  await myDay(page).getByRole("link", { name: "Bras" }).click()
  await expect(page).toHaveURL(`/me/workouts?workout=${workout.id}`)
  await expect(sheet(page, "Bras")).toContainText(
    "Dans 2 journées : Lundi, à 18:30 ; Samedi, à 10:00"
  )

  // Once it is deleted, the day asks for another one.
  await callApi(page, "DELETE", `/workouts/${workout.id}`)
  await page.goto("/")
  await myDay(page).getByRole("radio", { name: "Lundi" }).click()
  await myDay(page).getByRole("link", { name: "Séance à choisir" }).click()
  await expect(page).toHaveURL(`/me/days?edit=${id}`)
  await expect(page.getByLabel("Nom", { exact: true })).toHaveValue("Lundi")
})

test("what is deleted on your profile has left your day", async ({ page }) => {
  await openMyHome(page)
  await page.goto("/")
  await myDay(page).getByRole("radio", { name: "Repos" }).click()
  await expect(myDay(page)).toContainText("Zinc")

  // Without loading the site again: the page must not open with the old day.
  await menu(page).click()
  await menuItem(page, "Voir mon profil").click()
  // The home page also has links that name it.
  await expect(tab(page, "Compléments")).toBeVisible()
  await card(page, "Zinc").click()
  const days = page.waitForResponse(`${API}/users/me/diet-days`)
  await sheet(page).getByRole("button", { name: "Supprimer" }).click()
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await days
  await expect(toast(page, "Complément supprimé")).toBeVisible()

  await page.route(`${API}/users/me/diet-days`, (route) => route.abort())
  await page.getByRole("link", { name: "Accueil", exact: true }).click()
  await myDay(page).getByRole("radio", { name: "Repos" }).click()
  await expect(myDay(page)).toContainText("Déjeuner")
  await expect(myDay(page)).not.toContainText("Zinc")
})

test("a part that fails leaves the others", async ({ page }) => {
  await openMyHome(page)
  await page.route(`${API}/users/me/diet-days`, (route) => route.abort())
  await page.goto("/")

  await expect(myDay(page).getByRole("alert")).toContainText(
    "Impossible de joindre le serveur."
  )
  await expect(members(page)).toBeVisible()
  await expect(page.getByRole("alert")).toHaveCount(1)

  await page.unroute(`${API}/users/me/diet-days`)
  await button(page, "Réessayer").click()
  await expect(myDay(page)).toContainText("Journée ON")

  await page.route(`${API}/users/me/health-periods`, (route) => route.abort())
  await page.reload()
  await expect(health(page).getByRole("alert")).toContainText(
    "Impossible de joindre le serveur."
  )
  await expect(myDay(page)).toContainText("Journée ON")
  await expect(page.getByRole("alert")).toHaveCount(1)
  await page.unroute(`${API}/users/me/health-periods`)
  await button(page, "Réessayer").click()
  await expect(health(page)).toContainText("Remplir ma première fiche")
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test("what opens on your profile shows it from its top", async ({ page }) => {
    await openMyHome(page)
    await page.goto("/")
    await myDay(page).getByRole("link", { name: "Petit déjeuner" }).last().tap()
    await expect(sheet(page, "Petit déjeuner")).toBeVisible()
    await expect(page).toHaveURL(/\/me\/meals\?meal=/)
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    await waitForOpening(page)
    await page.keyboard.press("Escape")
    await expect(page).toHaveURL("/")
  })

  test("nothing sticks out of the home page, in both languages", async ({
    page,
  }) => {
    await openMyHome(page)
    await page.goto("/")
    await expect(myDay(page)).toContainText("Journée ON")
    const width = () =>
      page.evaluate(() => document.documentElement.scrollWidth)
    expect(await width()).toBe(390)

    await page.evaluate(() => localStorage.setItem("wdawt-language", "en"))
    await page.reload()
    await expect(page.getByRole("main")).toContainText("My day")
    await expect(page.getByRole("main")).toContainText("8:00 AM")
    expect(await width()).toBe(390)
  })
})

import { expect, test, type Page } from "@playwright/test"

import type { components } from "../src/api/schema.d.ts"

import {
  callApi,
  dayInParis,
  holdAnswer,
  inFrench,
  waitForOpening,
} from "./helpers.ts"
import {
  addLog,
  addWorkout,
  button,
  openMyProfile,
  question,
  toast,
  type Workout,
} from "./my-page.ts"

test.use({ locale: "fr-FR" })

type Chart = components["schemas"]["ChartResponse"]
type Settings = components["schemas"]["CreateChartRequest"]

const CHARTS = "/me/progress"
const BENCH = "Développé couché"

const set = (weight_kg: number | null, reps: number) => ({
  weight_kg,
  reps,
  rest_seconds: 120,
})
const PUSH = {
  name: "Push",
  tasks: [
    {
      method: "top_set",
      exercises: [
        { name: BENCH, muscle: "chest", sets: [set(60, 5), set(50, 8)] },
      ],
    },
    {
      method: "classic",
      exercises: [{ name: "Écarté", muscle: "chest", sets: [set(20, 12)] }],
    },
  ],
}
const LEGS = {
  name: "Legs",
  tasks: [
    {
      method: "classic",
      exercises: [
        { name: "Squat", muscle: "quads", sets: [set(80, 8), set(80, 8)] },
      ],
    },
  ],
}

const plot = (page: Page, name: string) =>
  page.getByRole("group", { name, exact: true })
const curve = (page: Page, name: string, legend: RegExp) =>
  plot(page, name).getByRole("button", { name: legend })
const form = (page: Page) =>
  page.getByRole("dialog", {
    name: /^(Ajouter un|Configurer le) graphique$/,
  })
const search = (page: Page) =>
  form(page).getByRole("combobox", { name: "Muscles ou exercices" })
const chip = (page: Page, group: string, name: string) =>
  form(page)
    .getByRole("group", { name: group, exact: true })
    .getByRole("button", { name, exact: true })
const segment = (page: Page, group: string, name: string) =>
  form(page)
    .getByRole("radiogroup", { name: group, exact: true })
    .getByRole("radio", { name, exact: true })
const names = (page: Page) =>
  page.getByRole("main").getByRole("heading", { level: 3 })
const listMine = (page: Page) =>
  callApi<Chart[]>(page, "GET", "/users/me/charts?period=12w")

/** Two workouts: Push three times, from 50 to 60 kg, and Legs once. */
async function openTrained(page: Page) {
  await openMyProfile(page)
  const push = await addWorkout(page, PUSH)
  const legs = await addWorkout(page, LEGS)
  await addLog(page, push, dayInParis(21), 50)
  await addLog(page, push, dayInParis(14), 55)
  await addLog(page, legs, dayInParis(12))
  await addLog(page, push, dayInParis(7), 60)
  return { push, legs }
}

const exerciseOf = ({ tasks }: Workout, name: string) =>
  tasks.flatMap(({ exercises }) => exercises).find((one) => one.name === name)!
    .exercise_id

const addChart = (page: Page, chart: Partial<Settings>) =>
  callApi<Chart>(page, "POST", "/charts", {
    indicators: ["volume"],
    form: "bar",
    ...chart,
  })

async function openTemplate(page: Page, name: string) {
  await page.goto(`${CHARTS}?add`)
  await form(page).getByRole("button", { name }).click()
  await expect(button(page, "Ajouter le graphique")).toBeVisible()
}

async function openMenu(page: Page, name: string) {
  await plot(page, name)
    .getByRole("button", { name: `Autres actions pour ${name}` })
    .click()
  await waitForOpening(page, "menu")
}

test("the first chart comes from a template", async ({ page }) => {
  await openTrained(page)
  await page
    .getByRole("banner")
    .getByRole("button", { name: "Ouvrir le menu du profil" })
    .click()
  await page.getByRole("menuitem", { name: "Ma progression" }).click()
  await expect(page).toHaveURL(CHARTS)
  await expect(page.getByRole("main")).toContainText(
    "Ajoute ton premier graphique"
  )

  await page
    .getByRole("main")
    .getByRole("link", { name: "Ajouter un graphique" })
    .first()
    .click()
  await expect(page).toHaveURL(`${CHARTS}?add`)
  await form(page).getByRole("button", { name: "Un exercice" }).click()

  // It is drawn at once, with the exercise that is done the most.
  const name = `${BENCH} : charge la plus lourde`
  await expect(plot(page, name)).toContainText(/60\skg/)
  await expect(plot(page, name)).toContainText("+10")
  await button(page, "Ajouter le graphique").click()
  await expect(toast(page, "Graphique ajouté")).toBeVisible()
  await expect(form(page)).toBeHidden()
  await expect(page).toHaveURL(CHARTS)
  await expect(curve(page, name, /^Top set/)).toContainText("+10")
  await expect(curve(page, name, /^Back-off/)).toBeVisible()
  // The card that opened the form is gone.
  await expect(
    plot(page, name).getByRole("link", { name: `Configurer ${name}` })
  ).toBeFocused()
  expect(await listMine(page)).toMatchObject([
    { name: null, indicators: ["heaviest_weight"], methods: [], period: null },
  ])
})

test("a chart is made of what its owner looks for", async ({ page }) => {
  await openTrained(page)
  await openTemplate(page, "Partir de zéro")
  await expect(form(page)).toContainText(
    "Choisis au moins un exercice ou un muscle pour voir sa courbe."
  )
  await button(page, "Ajouter le graphique").click()
  await expect(form(page)).toContainText(
    "Choisis au moins un exercice ou un muscle."
  )
  await expect(search(page)).toBeFocused()

  // Enter takes the first one, and does not send the form.
  await search(page).fill("squ")
  await expect(page.getByRole("option")).toHaveText(["Squat1 fois"])
  await page.keyboard.press("Enter")
  await expect(button(page, "Retirer Squat")).toBeVisible()
  await expect(search(page)).toHaveValue("")
  await search(page).fill("pect")
  await page.getByRole("option", { name: "Pectoraux" }).click()
  await search(page).fill("rameur")
  await expect(form(page)).toContainText("Rien de validé pour « rameur ».")
  await search(page).fill("")
  await page.keyboard.press("Escape")

  await chip(page, "Indicateurs", "Volume").click()
  await expect(form(page)).toContainText(
    "Deux indicateurs se lisent l'un sous l'autre"
  )
  await chip(page, "Indicateurs", "Charge la plus lourde").click()
  await segment(page, "Affichage", "Barres").click()
  await chip(page, "Période", "6 mois").click()

  await button(page, "Plus d'options").click()
  await segment(page, "Un point par", "Mois").click()
  await segment(page, "Une courbe par", "Tout").click()
  // The last option is far below: it is reached.
  await form(page).getByRole("switch", { name: "Partir de zéro" }).click()
  await form(page).getByLabel("Objectif").fill("zéro")
  await form(page).getByLabel("Nom").fill("Mes jambes et mes pecs")
  await button(page, "Ajouter le graphique").click()
  await expect(form(page).getByLabel("Objectif")).toBeFocused()
  await expect(form(page).getByLabel("Objectif")).toHaveAttribute(
    "aria-invalid",
    "true"
  )
  await form(page).getByLabel("Objectif").fill("12,5")
  await button(page, "Ajouter le graphique").click()
  await expect(form(page)).toBeHidden()
  await expect(plot(page, "Mes jambes et mes pecs")).toContainText(
    "Volume en séries, par mois, 6 mois"
  )

  const [chart] = await listMine(page)
  expect(chart).toMatchObject({
    exercises: [{ name: "Squat" }],
    muscles: ["chest"],
    indicators: ["volume"],
    form: "bar",
    split: "all",
    by: "month",
    period: "6m",
    goal: 12.5,
    zero: true,
  })
})

test("the colours, the curves and the figures of a chart", async ({ page }) => {
  const { push } = await openTrained(page)
  const chart = await addChart(page, {
    name: "Mon couché",
    exercise_ids: [exerciseOf(push, BENCH)],
    indicators: ["heaviest_weight"],
    form: "line",
  })
  await page.goto(CHARTS)
  await plot(page, "Mon couché")
    .getByRole("link", { name: "Configurer Mon couché" })
    .click()
  await expect(page).toHaveURL(`${CHARTS}?chart=${chart.id}`)
  const color = (of: string, name: string) =>
    form(page)
      .getByRole("radiogroup", { name: `Couleur de ${of}` })
      .getByRole("radio", { name })
  await expect(color("Top set", "Vert")).toBeChecked()
  await expect(color("Back-off", "Orange")).toBeChecked()
  // Two curves never have the same one.
  await color("Top set", "Orange").click()
  await expect(color("Back-off", "Vert")).toBeChecked()
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  await expect(form(page)).toBeHidden()
  const [saved] = await listMine(page)
  expect(Object.values(saved.colors)).toEqual([2, 1])

  // Each curve can be hidden, and shown again.
  const topSet = curve(page, "Mon couché", /^Top set/)
  await expect(topSet).toHaveAttribute("aria-pressed", "true")
  await topSet.click()
  await expect(topSet).toHaveAttribute("aria-pressed", "false")
  await topSet.click()

  // The arrow keys go from one workout to another.
  const slider = plot(page, "Mon couché").getByRole("slider")
  await slider.focus()
  await page.keyboard.press("Home")
  await expect(slider).toHaveAttribute("aria-valuetext", /Top set 50\skg\s×\s5/)
  await page.keyboard.press("ArrowRight")
  await expect(slider).toHaveAttribute("aria-valuetext", /Top set 55\skg\s×\s5/)
  await page.keyboard.press("End")
  await expect(slider).toHaveAttribute("aria-valuetext", /Top set 60\skg\s×\s5/)

  await openMenu(page, "Mon couché")
  await page.getByRole("menuitem", { name: "Voir les chiffres" }).click()
  const rows = plot(page, "Mon couché").getByRole("row")
  await expect(rows).toHaveCount(4)
  await expect(rows.nth(1)).toContainText(/60\skg\s×\s5\s*60\skg\s×\s8/)
  await expect(rows.nth(3)).toContainText(
    inFrench(dayInParis(21), { day: "numeric", month: "short" })
  )
  await openMenu(page, "Mon couché")
  await page.getByRole("menuitem", { name: "Revoir le graphique" }).click()
  await expect(slider).toBeVisible()
})

test("a chart is duplicated, then deleted", async ({ page }) => {
  await openTrained(page)
  await addChart(page, { name: "Volume" })
  await addChart(page, { name: "Régularité", indicators: ["workouts"] })
  await page.goto(CHARTS)
  await openMenu(page, "Volume")
  await page.getByRole("menuitem", { name: "Dupliquer" }).click()
  await expect(toast(page, "Graphique dupliqué")).toBeVisible()
  // The copy comes after the chart.
  await expect(names(page)).toHaveText([
    "Volume",
    "Volume (copie)",
    "Régularité",
  ])
  await button(page, "Configurer").click()
  await expect(form(page).getByLabel("Nom")).toHaveValue("Volume (copie)")
  await button(page, "Annuler").click()
  await expect(page).toHaveURL(CHARTS)

  await openMenu(page, "Volume (copie)")
  await page.getByRole("menuitem", { name: "Supprimer" }).click()
  await expect(question(page)).toContainText("Supprimer « Volume (copie) » ?")
  await expect(question(page)).toContainText(
    "Tes séances validées restent dans ton historique."
  )
  await button(page, "Supprimer").click()
  await expect(toast(page, "Graphique supprimé")).toBeVisible()
  await expect(names(page)).toHaveText(["Volume", "Régularité"])
  await expect(
    page.getByRole("link", { name: "Ajouter un graphique" }).first()
  ).toBeFocused()
  await page.goto(`${CHARTS}/history`)
  await expect(
    page.getByRole("navigation", { name: "Rubriques de la page" })
  ).toContainText("Historique 4")
})

test("a chart is duplicated at its place, even when another tab added one", async ({
  page,
}) => {
  await openTrained(page)
  await addChart(page, { name: "Un" })
  await addChart(page, { name: "Deux" })
  await page.goto(CHARTS)
  await expect(names(page)).toHaveCount(2)
  await addChart(page, { name: "Trois" })
  await openMenu(page, "Un")
  await page.getByRole("menuitem", { name: "Dupliquer" }).click()
  await expect(toast(page, "Graphique dupliqué")).toBeVisible()
  await expect(names(page)).toHaveText(["Un", "Un (copie)", "Deux", "Trois"])
})

test("each curve keeps its colour when others come and go", async ({
  page,
}) => {
  const { push, legs } = await openTrained(page)
  await addChart(page, {
    name: "Mes bases",
    exercise_ids: [
      exerciseOf(push, BENCH),
      exerciseOf(push, "Écarté"),
      exerciseOf(legs, "Squat"),
    ],
    indicators: ["heaviest_weight"],
    split: "exercise",
    form: "line",
  })
  const color = (of: RegExp) =>
    form(page).getByRole("radiogroup", { name: of }).getByRole("radio", {
      checked: true,
    })
  await page.goto(CHARTS)
  await page.getByRole("link", { name: "Configurer Mes bases" }).click()
  await expect(color(/couché/)).toHaveAccessibleName("Vert")
  await expect(color(/Écarté/)).toHaveAccessibleName("Orange")
  await expect(color(/Squat/)).toHaveAccessibleName("Bleu")

  await button(page, `Retirer ${BENCH}`).click()
  await expect(color(/couché/)).toHaveCount(0)
  await expect(color(/Écarté/)).toHaveAccessibleName("Orange")
  await expect(color(/Squat/)).toHaveAccessibleName("Bleu")
  await search(page).fill("couché")
  await page.getByRole("option", { name: BENCH }).click()
  await expect(color(/couché/)).toHaveAccessibleName("Vert")
  await expect(color(/Squat/)).toHaveAccessibleName("Bleu")
})

test("two exercises with the same name have their muscle", async ({ page }) => {
  await openMyProfile(page)
  const ids = []
  for (const muscle of ["back", "biceps"]) {
    const { id, ...workout } = await addWorkout(page, {
      name: "Pull",
      tasks: [
        {
          method: "classic",
          exercises: [{ name: "Tirage", muscle, sets: [set(40, 10)] }],
        },
      ],
    })
    await addLog(page, { id, ...workout }, dayInParis(7))
    const exercise = exerciseOf({ id, ...workout }, "Tirage")
    await addChart(page, {
      exercise_ids: [exercise],
      indicators: ["heaviest_weight"],
      form: "line",
    })
    ids.push(exercise)
    if (muscle === "back") {
      await callApi(page, "DELETE", `/workouts/${id}`)
      await callApi(page, "DELETE", `/exercises/${exercise}`)
    }
  }
  expect(ids[0]).not.toBe(ids[1])
  const back = "Tirage (Dos) : charge la plus lourde"
  const biceps = "Tirage (Biceps) : charge la plus lourde"
  await page.goto(CHARTS)
  await expect(names(page)).toHaveText([back, biceps])

  // The former one left the list: only its chart still has it, beside the other one.
  await page.getByRole("link", { name: `Configurer ${back}` }).click()
  await expect(button(page, "Retirer Tirage (Dos)")).toBeVisible()
  await search(page).fill("tirage")
  await page.getByRole("option", { name: "Tirage (Biceps)" }).click()
  await expect(button(page, "Retirer Tirage (Biceps)")).toBeVisible()
  for (const name of ["Tirage (Dos)", "Tirage (Biceps)"]) {
    await expect(
      form(page).getByRole("radiogroup", { name: `Couleur de ${name}` })
    ).toBeVisible()
  }
})

test("saving at once keeps nothing of the exercise before", async ({
  page,
}) => {
  const { push, legs } = await openTrained(page)
  await addChart(page, {
    name: "Ma force",
    exercise_ids: [exerciseOf(push, BENCH)],
    indicators: ["heaviest_weight"],
    methods: ["top_set"],
    form: "line",
  })
  await page.goto(CHARTS)
  await page.getByRole("link", { name: "Configurer Ma force" }).click()
  await waitForOpening(page)
  await button(page, `Retirer ${BENCH}`).click()
  await search(page).fill("squat")
  await page.getByRole("option", { name: "Squat" }).click()
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  await expect(form(page)).toBeHidden()
  // The squat only has classic sets.
  expect(await listMine(page)).toMatchObject([
    { exercises: [{ id: exerciseOf(legs, "Squat") }], methods: [] },
  ])
  await expect(plot(page, "Ma force")).toContainText(/80\skg/)
})

test("a chart says what it cannot draw, and draws what does not change", async ({
  page,
}) => {
  await openMyProfile(page)
  const pull = await addWorkout(page, {
    name: "Pull",
    tasks: [
      {
        method: "classic",
        exercises: [{ name: "Tractions", sets: [set(null, 8)] }],
      },
      {
        method: "classic",
        exercises: [{ name: "Rowing", sets: [set(60, 8)] }],
      },
    ],
  })
  await addLog(page, pull, dayInParis(14))
  await addLog(page, pull, dayInParis(7))
  await addChart(page, {
    name: "Mes tractions",
    exercise_ids: [exerciseOf(pull, "Tractions")],
    indicators: ["heaviest_weight"],
    form: null,
  })
  await addChart(page, {
    name: "Mon rowing",
    exercise_ids: [exerciseOf(pull, "Rowing")],
    indicators: ["heaviest_weight"],
    unit: "percent",
    form: "line",
  })
  await page.goto(CHARTS)
  await expect(plot(page, "Mes tractions")).toContainText(
    "Aucun poids noté ici. Compare plutôt les répétitions."
  )
  await expect(plot(page, "Mon rowing")).toContainText(/\+1\s%/)
  await expect(plot(page, "Mon rowing").locator("path").last()).toHaveAttribute(
    "d",
    /^M[\d. ]+100L[\d. ]+100$/
  )

  // A change has no goal, and a goal in kg says nothing about repetitions.
  await page.getByRole("link", { name: "Configurer Mon rowing" }).click()
  await button(page, "Plus d'options").click()
  const goal = form(page).getByLabel("Objectif")
  await expect(goal).toHaveCount(0)
  await segment(page, "Valeurs", "Réelles").click()
  await goal.fill("70")
  await expect(form(page)).toContainText(/Objectif 70\skg/)
  await chip(page, "Indicateurs", "Volume").click()
  await expect(goal).toHaveValue("70")
  await chip(page, "Indicateurs", "Charge la plus lourde").click()
  await expect(goal).toHaveValue("")
})

test("the charts are put in order, and the page remembers how it is read", async ({
  page,
}) => {
  await openTrained(page)
  for (const name of ["Un", "Deux", "Trois"]) await addChart(page, { name })
  await page.goto(CHARTS)
  await expect(names(page)).toHaveText(["Un", "Deux", "Trois"])
  await page
    .getByRole("link", { name: "Ranger" })
    .filter({ visible: true })
    .click()
  await expect(page).toHaveURL(`${CHARTS}?reorder`)
  await button(page, "Monter Trois").click()
  await button(page, "Monter Trois").click()
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Ordre enregistré")).toBeVisible()
  await expect(names(page)).toHaveText(["Trois", "Un", "Deux"])

  const period = page.getByRole("combobox", {
    name: "Période de tous les graphiques",
  })
  await expect(period).toHaveValue("12w")
  await period.selectOption("1 an")
  await page.getByRole("radio", { name: "6", exact: true }).click()
  await page.reload()
  await expect(names(page)).toHaveText(["Trois", "Un", "Deux"])
  await expect(period).toHaveValue("1y")
  await expect(page.getByRole("radio", { name: "6" })).toBeChecked()
})

test("the sets of a week are counted muscle by muscle", async ({ page }) => {
  await openMyProfile(page)
  const push = await addWorkout(page, PUSH)
  const rowing = await addWorkout(page, {
    name: "Cardio",
    tasks: [
      {
        method: "classic",
        exercises: [{ name: "Rameur", sets: [set(null, 30)] }],
      },
    ],
  })
  await addLog(page, push, dayInParis())
  await addLog(page, push, dayInParis(7))
  await addLog(page, push, dayInParis(7))
  await addLog(page, push, dayInParis(21))
  await addLog(page, rowing, dayInParis())
  await addChart(page, { form: "week" })
  await page.goto(CHARTS)
  const week = plot(page, "Volume de la semaine")
  await expect(week).toContainText("Cette semaine")
  await expect(week).toContainText(/Pectoraux\s*3/)
  await button(page, "Semaine précédente").click()
  await expect(week).toContainText("La semaine dernière")
  await expect(week).toContainText(/Pectoraux\s*6/)
  // Two clicks before the first answer.
  const letGo = await holdAnswer(page, "POST", /charts\/preview/)
  await button(page, "Semaine précédente").dblclick()
  letGo()
  await expect(week).toContainText(/Pectoraux\s*3/)
  await expect(button(page, "Semaine précédente")).toBeDisabled()
  await button(page, "Semaine suivante").click({ clickCount: 3 })
  await expect(week).toContainText("Cette semaine")
  await expect(week).toContainText(/Pectoraux\s*3/)

  // An exercise without a muscle does not count until it has one.
  await expect(week).toContainText("Rameur n'a pas encore de muscle")
  await week.getByRole("button", { name: "Choisir" }).click()
  await expect(page).toHaveURL(`${CHARTS}?exercises`)
  await page
    .getByRole("combobox", { name: "Muscle de Rameur" })
    .selectOption("Dos")
  // It is saved at once.
  await expect(page.getByRole("dialog")).not.toContainText("n'a pas encore")
  await page.keyboard.press("Escape")
  await expect(page).toHaveURL(CHARTS)
  await expect(week).toContainText(/Dos\s*1/)
  await expect(week).not.toContainText("pas encore de muscle")
})

test("nothing chosen is lost without a question", async ({ page }) => {
  await openTrained(page)
  await page.goto(CHARTS)
  await page
    .getByRole("main")
    .getByRole("link", { name: "Ajouter un graphique" })
    .first()
    .click()
  await form(page).getByRole("button", { name: "Un exercice" }).click()
  const back = button(page, "Revenir aux modèles")
  // Nothing is changed yet.
  await back.click()
  await form(page).getByRole("button", { name: "Régularité" }).click()
  await expect(plot(page, "Séances validées")).toBeVisible()
  await chip(page, "Période", "1 an").click()

  await back.click()
  await expect(question(page)).toContainText("Quitter sans enregistrer ?")
  await button(page, "Rester").click()
  await expect(chip(page, "Période", "1 an")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await button(page, "Annuler").click()
  await button(page, "Rester").click()
  await page.goBack()
  await expect(question(page)).toBeVisible()
  await button(page, "Quitter").click()
  await expect(form(page)).toBeHidden()
  expect(await listMine(page)).toEqual([])
})

test("nobody else sees the progress of a member", async ({ page }) => {
  await openMyProfile(page)
  await page.goto(CHARTS)
  await expect(page.getByRole("main")).toContainText(
    "Valide ta première séance"
  )
  await page.getByRole("link", { name: "Voir mes séances" }).click()
  await expect(page).toHaveURL("/me/workouts")
  await page.evaluate(() => localStorage.clear())
  await page.goto(CHARTS)
  await expect(page).toHaveURL(/^[^?]*\/login/)
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test("the form scrolls down to its last option", async ({ page }) => {
    await openTrained(page)
    await openTemplate(page, "Un exercice, méthode par méthode")
    await button(page, "Plus d'options").click()
    const trend = form(page).getByRole("switch", { name: "Tendance" })
    await trend.click()
    await expect(trend).toBeChecked()
    await form(page)
      .getByRole("radiogroup", { name: "Couleur de Top set" })
      .getByRole("radio", { name: "Rose" })
      .click()
    await button(page, "Ajouter le graphique").click()
    await expect(toast(page, "Graphique ajouté")).toBeVisible()
    expect(await listMine(page)).toMatchObject([
      { trend: true, colors: expect.objectContaining({}) },
    ])
    await expect(page.getByRole("radio", { name: "2" })).toBeChecked()
  })
})

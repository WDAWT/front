import { expect, test, type Page } from "@playwright/test"

import type { components } from "../src/api/schema.d.ts"

import {
  callApi,
  dayInParis,
  inFrench,
  logIn,
  PASSWORD,
  signUp,
  waitForOpening,
} from "./helpers.ts"
import { button, question, toast } from "./my-page.ts"

test.use({ locale: "fr-FR" })

type Chart = components["schemas"]["HealthChartResponse"]
type Settings = components["schemas"]["CreateHealthChartRequest"]
type Entry = components["schemas"]["HealthEntryResponse"]

const STATS = "/me/health/stats"
const LIST = "/users/me/health-charts?period=12w"

const main = (page: Page) => page.getByRole("main")
const plot = (page: Page, name: string) =>
  page.getByRole("group", { name, exact: true })
const curve = (page: Page, name: string, legend: RegExp) =>
  plot(page, name).getByRole("button", { name: legend })
const form = (page: Page) =>
  page.getByRole("dialog", {
    name: /^(Ajouter un|Configurer le) graphique$/,
  })
const chip = (page: Page, name: string, group = "Indicateurs") =>
  form(page)
    .getByRole("group", { name: group, exact: true })
    .getByRole("button", { name, exact: true })
const segment = (page: Page, group: string, name: string) =>
  form(page)
    .getByRole("radiogroup", { name: group, exact: true })
    .getByRole("radio", { name, exact: true })
const names = (page: Page) => main(page).getByRole("heading", { level: 3 })
const listMine = (page: Page) => callApi<Chart[]>(page, "GET", LIST)

const fillIn = (page: Page, daysAgo: number, answers: Partial<Entry>) =>
  callApi<Entry>(page, "POST", "/health-entries", {
    period: "day",
    starts_on: dayInParis(daysAgo),
    ...answers,
  })

/** Three entries: the weight goes down, and nothing says how the second night was. */
async function openMyStats(page: Page) {
  await page.goto("/register")
  const member = await signUp(page)
  await fillIn(page, 6, {
    weight_kg: 65.5,
    sleep_minutes: 420,
    sleep_quality: 6,
    stress_level: 7,
    fatigue_level: 5,
    pain_level: 0,
  })
  await fillIn(page, 3, { weight_kg: 65, stress_level: 5 })
  await fillIn(page, 1, {
    weight_kg: 64.25,
    sleep_minutes: 465,
    sleep_quality: 8,
    stress_level: 3,
    fatigue_level: 4,
    pain_level: 0,
  })
  await page.goto("/me/health")
  await page.getByRole("link", { name: "Mes statistiques" }).click()
  await expect(page).toHaveURL(STATS)
  await expect(main(page)).toContainText("Personne d'autre que toi")
  return member
}

const addChart = (page: Page, chart: Partial<Settings>) =>
  callApi<Chart>(page, "POST", "/health-charts", {
    indicators: ["weight"],
    form: "line",
    ...chart,
  })

async function openTemplate(page: Page, name: string) {
  await page.goto(`${STATS}?add`)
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
  await openMyStats(page)
  await expect(main(page)).toContainText("Ajoute ton premier graphique")
  await main(page)
    .getByRole("link", { name: "Ajouter un graphique" })
    .first()
    .click()
  await expect(page).toHaveURL(`${STATS}?add`)
  await form(page).getByRole("button", { name: "Stress et fatigue" }).click()

  // It is drawn at once.
  const name = "Stress et fatigue"
  await expect(plot(page, name)).toContainText("Notes sur 10, à chaque fiche")
  await button(page, "Ajouter le graphique").click()
  await expect(toast(page, "Graphique ajouté")).toBeVisible()
  await expect(form(page)).toBeHidden()
  await expect(page).toHaveURL(STATS)
  await expect(curve(page, name, /^Stress/)).toContainText(/3\s*−4/)
  await expect(curve(page, name, /^Fatigue/)).toContainText(/4\s*−1/)
  await expect(
    plot(page, name).getByRole("link", { name: `Configurer ${name}` })
  ).toBeFocused()
  expect(await listMine(page)).toMatchObject([
    { name: null, indicators: ["stress_level", "fatigue_level"], period: null },
  ])

  await main(page).getByRole("link", { name: "Mon profil" }).click()
  await expect(page).toHaveURL("/me/health")
})

test("a chart compares what its owner picks, each unit on its scale", async ({
  page,
}) => {
  await openMyStats(page)
  await openTemplate(page, "Partir de zéro")
  // There is always one: the last one cannot be taken out.
  await expect(chip(page, "Poids")).toHaveAttribute("aria-pressed", "true")
  await chip(page, "Poids").click()
  await expect(chip(page, "Poids")).toHaveAttribute("aria-pressed", "true")

  await chip(page, "Durée du sommeil").click()
  await chip(page, "Stress, anxiété").click()
  await expect(form(page)).toContainText("Les notes partagent la même échelle.")
  const preview = plot(page, "Poids, durée du sommeil et stress")
  for (const scale of ["Poids, en kg", "Durée du sommeil", "Stress"]) {
    await expect(
      preview.getByRole("paragraph").filter({ hasText: scale }).last()
    ).toBeVisible()
  }

  // Six at most, and the seventh one waits.
  await chip(page, "Qualité du sommeil").click()
  await chip(page, "Qualité de la digestion").click()
  await chip(page, "Douleur").click()
  await expect(form(page)).toContainText("Six données au maximum")
  await expect(chip(page, "Fatigue")).toBeDisabled()
  await chip(page, "Qualité de la digestion").click()
  await expect(chip(page, "Fatigue")).toBeEnabled()
  await chip(page, "Qualité du sommeil").click()
  await chip(page, "Douleur").click()
  await chip(page, "Stress, anxiété").click()
  await chip(page, "Poids").click()

  await segment(page, "Affichage", "Barres").click()
  await chip(page, "6 mois", "Période").click()
  await button(page, "Plus d'options").click()
  await expect(segment(page, "Un point par", "Semaine")).toBeChecked()
  await segment(page, "Un point par", "Fiche").click()
  const goal = form(page).getByLabel("Objectif")
  await goal.fill("25")
  await form(page).getByLabel("Nom").fill("Mes nuits")
  await button(page, "Ajouter le graphique").click()
  await expect(goal).toBeFocused()
  await expect(form(page)).toContainText(/L'objectif va jusqu'à 24\sh/)
  // It is typed in hours, and the API keeps minutes.
  await goal.fill("7,5")
  await button(page, "Ajouter le graphique").click()
  await expect(form(page)).toBeHidden()
  await expect(plot(page, "Mes nuits")).toContainText(/Objectif 7\sh\s30/)
  await expect(plot(page, "Mes nuits")).toContainText(
    "Durée du sommeil, à chaque fiche, 6 mois"
  )
  expect(await listMine(page)).toMatchObject([
    {
      name: "Mes nuits",
      indicators: ["sleep_duration"],
      form: "bar",
      by: "entry",
      period: "6m",
      goal: 450,
    },
  ])
})

test("a chart already there is set up again", async ({ page }) => {
  await openMyStats(page)
  const chart = await addChart(page, {
    name: "Mon poids",
    goal: 63.5,
    indicators: ["weight", "stress_level"],
  })
  await page.goto(STATS)
  await plot(page, "Mon poids")
    .getByRole("link", { name: "Configurer Mon poids" })
    .click()
  await expect(page).toHaveURL(`${STATS}?chart=${chart.id}`)
  await button(page, "Plus d'options").click()
  const goal = form(page).getByLabel("Objectif")
  await expect(goal).toHaveValue("63,5")
  await expect(form(page)).toContainText("Pour : Poids")
  // A goal goes away with what it is about, and a change has none.
  await chip(page, "Poids").click()
  await expect(goal).toHaveValue("")
  await chip(page, "Poids").click()
  await segment(page, "Valeurs", "Évolution en %").click()
  await expect(goal).toHaveCount(0)
  await expect(curve(page, "Mon poids", /^Stress/).last()).toContainText(
    /[-−]57\s%/
  )

  const color = (of: string, name: string) =>
    form(page)
      .getByRole("radiogroup", { name: `Couleur de ${of}` })
      .getByRole("radio", { name })
  await color("Poids", "Orange").click()
  // Two curves never have the same one.
  await expect(color("Stress", "Vert")).toBeChecked()
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  await expect(form(page)).toBeHidden()
  expect(await listMine(page)).toMatchObject([
    {
      id: chart.id,
      unit: "percent",
      goal: null,
      colors: { weight: 2, stress_level: 1 },
    },
  ])
})

test("the curves are hidden, read with the keyboard, and shown as figures", async ({
  page,
}) => {
  await openMyStats(page)
  await addChart(page, {
    name: "Tout voir",
    indicators: ["weight", "sleep_duration", "pain_level"],
  })
  await page.goto(STATS)
  const chart = plot(page, "Tout voir")
  const weight = curve(page, "Tout voir", /^Poids/)
  await expect(weight).toContainText(/64,25\skg\s*−1,25/)
  await weight.click()
  await expect(weight).toHaveAttribute("aria-pressed", "false")
  await weight.click()

  const slider = chart.getByRole("slider")
  await slider.focus()
  await page.keyboard.press("Home")
  await expect(slider).toHaveAttribute(
    "aria-valuetext",
    /Poids 65,5\skg.*Durée du sommeil 7\sh.*Douleur 0 sur 10/
  )
  await page.keyboard.press("ArrowRight")
  // Nothing was said about that night: it is not 0.
  await expect(slider).toHaveAttribute("aria-valuetext", /Poids 65\skg/)
  await expect(slider).not.toHaveAttribute("aria-valuetext", /sommeil|Douleur/)

  await openMenu(page, "Tout voir")
  await page.getByRole("menuitem", { name: "Voir les chiffres" }).click()
  const rows = chart.getByRole("row")
  await expect(rows).toHaveCount(7)
  await expect(rows.nth(1)).toHaveText(/^Moyenne\s*64,9\skg\s*7\sh\s23\s*0$/)
  await expect(rows.nth(2)).toHaveText(/^Plus bas\s*64,25\skg\s*7\sh\s*0$/)
  await expect(rows.nth(3)).toHaveText(/^Plus haut\s*65,5\skg\s*7\sh\s45\s*0$/)
  await expect(rows.nth(5)).toContainText(
    inFrench(dayInParis(3), { day: "numeric", month: "short" })
  )
  await expect(rows.nth(5)).toContainText(/65\skg\s*–\s*–/)
  await openMenu(page, "Tout voir")
  await page.getByRole("menuitem", { name: "Revoir le graphique" }).click()
  await expect(slider).toBeVisible()
})

test("the charts are duplicated, put in order, then deleted", async ({
  page,
}) => {
  await openMyStats(page)
  await addChart(page, { name: "Un" })
  await addChart(page, { name: "Deux", indicators: ["pain_level"] })
  await page.goto(STATS)
  await openMenu(page, "Un")
  await page.getByRole("menuitem", { name: "Dupliquer" }).click()
  await expect(toast(page, "Graphique dupliqué")).toBeVisible()
  await expect(names(page)).toHaveText(["Un", "Un (copie)", "Deux"])

  await page
    .getByRole("link", { name: "Ranger" })
    .filter({ visible: true })
    .click()
  await expect(page).toHaveURL(`${STATS}?reorder`)
  await button(page, "Monter Deux").click()
  await button(page, "Monter Deux").click()
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Ordre enregistré")).toBeVisible()
  await expect(names(page)).toHaveText(["Deux", "Un", "Un (copie)"])

  await openMenu(page, "Un (copie)")
  await page.getByRole("menuitem", { name: "Supprimer" }).click()
  await expect(question(page)).toContainText("Supprimer « Un (copie) » ?")
  await expect(question(page)).toContainText("Tes fiches Santé restent là.")
  await button(page, "Supprimer").click()
  await expect(toast(page, "Graphique supprimé")).toBeVisible()
  await expect(names(page)).toHaveText(["Deux", "Un"])
  await page.goto("/me/health")
  await expect(
    page.getByRole("navigation", { name: "Rubriques du profil" })
  ).toContainText(/Santé\s3/)
})

test("the page remembers how it is read, apart from the workouts", async ({
  page,
}) => {
  await openMyStats(page)
  await addChart(page, { name: "Un" })
  await addChart(page, { name: "Deux", period: "4w" })
  await page.goto(STATS)
  const period = page.getByRole("combobox", {
    name: "Période de tous les graphiques",
  })
  const count = (name: string) => page.getByRole("radio", { name, exact: true })
  await expect(period).toHaveValue("12w")
  await expect(count("4")).toBeChecked()
  const asked = page.waitForRequest(/health-charts\?period=1y/)
  await period.selectOption("1 an")
  await asked
  await count("1").click()
  await page.reload()
  await expect(names(page)).toHaveText(["Un", "Deux"])
  await expect(period).toHaveValue("1y")
  await expect(count("1")).toBeChecked()
  // The training charts keep their own way.
  expect(
    await page.evaluate(() =>
      Object.keys(localStorage).filter((key) => key.includes("chart"))
    )
  ).toHaveLength(2)
})

test("an entry that changes is drawn at once", async ({ page }) => {
  await openMyStats(page)
  await addChart(page, { name: "Mon poids" })
  await page.goto("/me/health")
  await page.getByRole("link", { name: "Mes statistiques" }).click()
  await expect(curve(page, "Mon poids", /^Poids/)).toContainText(/64,25\skg/)

  await main(page).getByRole("link", { name: "Mon profil" }).click()
  await page
    .getByRole("link", { name: "Remplir la fiche d'aujourd'hui" })
    .click()
  await page.getByLabel("Poids").fill("63,8")
  await button(page, "Enregistrer").click()
  await expect(page).toHaveURL("/me/health")
  await page.getByRole("link", { name: "Mes statistiques" }).click()
  await expect(curve(page, "Mon poids", /^Poids/)).toContainText(
    /63,8\skg\s*−1,7/
  )
})

test("nothing chosen is lost without a question", async ({ page }) => {
  await openMyStats(page)
  await main(page)
    .getByRole("link", { name: "Ajouter un graphique" })
    .first()
    .click()
  await form(page).getByRole("button", { name: "Mon sommeil" }).click()
  await chip(page, "Fatigue").click()
  await button(page, "Revenir aux modèles").click()
  await expect(question(page)).toContainText("Quitter sans enregistrer ?")
  await button(page, "Rester").click()
  await expect(chip(page, "Fatigue")).toHaveAttribute("aria-pressed", "true")
  await page.goBack()
  await expect(question(page)).toBeVisible()
  await button(page, "Quitter").click()
  await expect(form(page)).toBeHidden()
  expect(await listMine(page)).toEqual([])
})

test("nobody else sees the statistics, even of entries that are shared", async ({
  page,
  browser,
}) => {
  const owner = await openMyStats(page)
  const chart = await addChart(page, { name: "Mon poids" })
  const { id } = await callApi<{ id: string }>(page, "GET", "/users/me")

  const other = await browser.newContext({ locale: "fr-FR" })
  const reader = await other.newPage()
  await reader.goto(STATS)
  await expect(reader).toHaveURL(/^[^?]*\/login/)
  await reader.goto(`/register?next=/users/${id}/health`)
  await signUp(reader)
  await expect(main(reader)).toContainText(/64,25\skg/)
  await expect(
    reader.getByRole("link", { name: "Mes statistiques" })
  ).toHaveCount(0)
  // Not even by its address.
  await expect(
    callApi(reader, "PATCH", `/health-charts/${chart.id}`, { name: "Vu" })
  ).rejects.toThrow(/not_found/)
  expect(await listMine(reader)).toEqual([])
  await reader.goto(STATS)
  await expect(main(reader)).toContainText("Remplis ta première fiche")
  await reader.getByRole("link", { name: "Remplir ma première fiche" }).click()
  await expect(reader).toHaveURL("/me/health?add")
  await other.close()

  // Private entries are still drawn for their owner.
  await callApi(page, "PATCH", "/users/me", { health_shared: false })
  await page.goto(STATS)
  await expect(curve(page, "Mon poids", /^Poids/)).toContainText(/64,25\skg/)
  await page.evaluate(() => localStorage.clear())
  await page.goto(`/login?next=${STATS}`)
  await logIn(page, owner.email, PASSWORD)
  await expect(names(page)).toHaveText(["Mon poids"])
})

test.describe("on a phone, in English", () => {
  test.use({
    locale: "en-GB",
    viewport: { width: 360, height: 640 },
    hasTouch: true,
    isMobile: true,
  })

  test("nothing sticks out of the charts or of their form", async ({
    page,
  }) => {
    await page.goto("/register")
    await page
      .getByLabel("Username")
      .fill(`Test ${crypto.randomUUID()}`.slice(0, 18))
    await page.getByLabel("E-mail").fill(`${crypto.randomUUID()}@example.com`)
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
    await button(page, "Create my account").tap()
    await expect(button(page, "Open the profile menu")).toBeVisible()
    for (const [daysAgo, sleep_minutes] of [
      [5, 390],
      [2, 455],
    ]) {
      await fillIn(page, daysAgo, {
        weight_kg: 64,
        sleep_minutes,
        stress_level: 4,
      })
    }
    await addChart(page, {
      indicators: ["weight", "sleep_duration", "stress_level"],
    })
    await page.goto("/me/health")
    await page
      .getByRole("link", { name: "Statistics", exact: true })
      .filter({ visible: true })
      .tap()
    await expect(page).toHaveURL(STATS)

    /** What is out of the screen, and what is out of its card. */
    const tooWide = () =>
      page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement
        const cards = [...document.querySelectorAll("main [role=group], form")]
        return [
          ...(scrollWidth > clientWidth ? ["the page"] : []),
          ...cards.flatMap((card) => {
            const { left, right } = card.getBoundingClientRect()
            return [...card.querySelectorAll("span, p, button, h3")]
              .filter((one) => {
                const box = one.getBoundingClientRect()
                return box.width > 1 && (box.left < left || box.right > right)
              })
              .map((one) => one.outerHTML.slice(0, 200))
          }),
        ]
      })
    const name = "Weight, hours of sleep, and stress"
    await expect(plot(page, name)).toContainText("7 h 35 min")
    expect(await tooWide()).toEqual([])

    await page.getByRole("link", { name: `Set up ${name}` }).tap()
    await waitForOpening(page)
    await button(page, "More options").tap()
    const trend = page.getByRole("switch", { name: "Trend" })
    await trend.tap()
    await expect(trend).toBeChecked()
    expect(await tooWide()).toEqual([])
    await button(page, "Save").tap()
    await expect(page).toHaveURL(STATS)
    expect(
      (await callApi<Chart[]>(page, "GET", LIST)).map(({ trend }) => trend)
    ).toEqual([true])
  })
})

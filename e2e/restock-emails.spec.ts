import { readFileSync } from "node:fs"

import { expect, test, type Page } from "@playwright/test"

import type { components } from "../src/api/schema.d.ts"

import {
  API,
  buy,
  callApi,
  dayInParis,
  emailsOf,
  holdAnswer,
  inFrench,
  renewEmails,
  runJob,
  signUp,
  signUpAndConfirm,
  SUPPLEMENT,
} from "./helpers.ts"
import { button, comeBack, question, toast } from "./my-page.ts"

test.use({ locale: "fr-FR" })

// One after the other: one of them sends the e-mails of everyone.
test.describe.configure({ mode: "default" })

test.beforeEach(renewEmails)

type RestockEmails = components["schemas"]["RestockEmailsResponse"]

const LONG_DAY = { weekday: "long", day: "numeric", month: "long" } as const
const OFFLINE = "Impossible de joindre le serveur. Vérifie ta connexion."

const byEmail = (page: Page) =>
  page.getByRole("switch", { name: "Rappels de stock par e-mail" })
const threshold = (page: Page, name: string) =>
  page
    .getByRole("radiogroup", { name: "Seuil" })
    .getByRole("radio", { name, exact: true })
const myThreshold = (page: Page) => page.getByLabel("Ton seuil")
const section = (page: Page) =>
  page.getByRole("region", { name: "Rappels de stock" })
const MY_EMAILS = /\/users\/me\/restock-emails$/
/** What the page asks the API to change, from now on. */
function countEdits(page: Page) {
  const edits: object[] = []
  page.on("request", (request) => {
    if (request.method() === "PATCH" && MY_EMAILS.test(request.url())) {
      edits.push(request.postDataJSON() as object)
    }
  })
  return edits
}
const settingsOf = (page: Page) =>
  callApi<RestockEmails>(page, "GET", "/users/me/restock-emails")

/** A new member whose address is confirmed, with supplements that last some days. */
async function openSettings(page: Page, ...lasting: number[]) {
  await page.goto("/register?next=/settings")
  const member = await signUpAndConfirm(page)
  for (const days of lasting) {
    const { id } = await callApi<{ id: string }>(page, "POST", "/supplements", {
      ...SUPPLEMENT,
      dose_amount: 1,
      name: `Pour ${days} jours`,
    })
    await buy(page, id, days)
  }
  await expect(byEmail(page)).toBeEnabled()
  return member
}

async function turnOn(page: Page) {
  await byEmail(page).click()
  await expect(toast(page, "Rappels par e-mail activés")).toBeVisible()
}

test("an address must be confirmed before it receives reminders", async ({
  context,
  page,
}) => {
  await page.goto("/register?next=/settings")
  const { email } = await signUp(page)
  await expect(byEmail(page)).toBeDisabled()
  await expect(byEmail(page)).not.toBeChecked()
  await expect(byEmail(page)).toHaveAccessibleDescription(
    "Confirme d'abord ton adresse e-mail."
  )

  await section(page).getByRole("button", { name: "Recevoir un lien" }).click()
  await expect(toast(page, `Lien envoyé à ${email}`)).toBeVisible()
  const [{ link }] = await emailsOf(page, email, 2)
  const otherTab = await context.newPage()
  await otherTab.goto(link)
  await button(otherTab, "Confirmer mon adresse").click()
  await expect(otherTab.getByRole("heading", { level: 1 })).toHaveText(
    "Adresse confirmée"
  )

  await comeBack(page)
  await expect(byEmail(page)).toBeEnabled()
  await expect(button(page, "Recevoir un lien")).toHaveCount(0)
  await turnOn(page)
})

test("the reminders by e-mail are turned on, then off", async ({ page }) => {
  const { email } = await openSettings(page, 20, 29, 50)
  await expect(byEmail(page)).not.toBeChecked()
  await expect(byEmail(page)).toHaveAccessibleDescription(
    "Un e-mail quand il est temps de racheter, avec tes liens d'achat et tes codes promo."
  )
  await expect(threshold(page, "30 jours")).toHaveCount(0)
  await expect(section(page)).not.toContainText("Calendrier")

  await turnOn(page)
  await expect(byEmail(page)).toHaveAccessibleDescription(
    `Un e-mail à ${email} quand un complément passe sous ton seuil.`
  )
  await expect(threshold(page, "30 jours")).toBeChecked()
  await expect(section(page)).toContainText(
    /(Ce|Demain) matin, un premier e-mail avec les 2 compléments déjà sous ce seuil\./
  )
  await expect(
    section(page).getByRole("link", { name: "Ajouter à mon calendrier" })
  ).toBeVisible()

  await page.reload()
  await expect(byEmail(page)).toBeChecked()
  await expect(threshold(page, "30 jours")).toBeChecked()

  await byEmail(page).press("Space")
  await expect(toast(page, "Rappels par e-mail désactivés")).toBeVisible()
  await expect(byEmail(page)).not.toBeChecked()
  await expect(threshold(page, "30 jours")).toHaveCount(0)
  expect(await settingsOf(page)).toMatchObject({ enabled: false })
})

test("the threshold is one of three choices, or another one", async ({
  page,
}) => {
  await openSettings(page, 20, 29, 50, 90)
  await turnOn(page)

  await threshold(page, "60 jours").click()
  await expect(toast(page, "Enregistré")).toBeVisible()
  await expect(section(page)).toContainText("les 3 compléments")
  expect(await settingsOf(page)).toMatchObject({ threshold_days: 60 })
  await expect(myThreshold(page)).toHaveCount(0)

  await threshold(page, "Autre").click()
  await expect(myThreshold(page)).toHaveValue("60")
  await expect(myThreshold(page)).toHaveAccessibleDescription(
    "jours De 8 à 365 jours."
  )
  await myThreshold(page).fill("7")
  await myThreshold(page).press("Enter")
  await expect(myThreshold(page)).toHaveAccessibleDescription(
    "jours Choisis un nombre entre 8 et 365."
  )
  await expect(myThreshold(page)).toBeFocused()
  await expect(section(page)).not.toContainText("premier e-mail")
  expect(await settingsOf(page)).toMatchObject({ threshold_days: 60 })

  await myThreshold(page).fill("100")
  await expect(myThreshold(page)).toHaveAccessibleDescription(
    "jours De 8 à 365 jours."
  )
  await section(page).getByRole("button", { name: "Enregistrer" }).click()
  await expect(section(page)).toContainText("les 4 compléments")
  expect(await settingsOf(page)).toMatchObject({ threshold_days: 100 })
  await page.reload()
  await expect(threshold(page, "Autre")).toBeChecked()
  await expect(myThreshold(page)).toHaveValue("100")

  // It is one of the three choices: the field is no longer needed.
  await myThreshold(page).fill("30")
  await myThreshold(page).press("Enter")
  await expect(threshold(page, "30 jours")).toBeChecked()
  await expect(threshold(page, "30 jours")).toBeFocused()
  await expect(myThreshold(page)).toHaveCount(0)
  await expect(section(page)).toContainText("les 2 compléments")
  expect(await settingsOf(page)).toMatchObject({ threshold_days: 30 })
})

test("the last of several quick choices is the one that is saved", async ({
  page,
}) => {
  await openSettings(page, 20)
  await turnOn(page)
  const sent = countEdits(page)
  const letGo = await holdAnswer(page, "PATCH", MY_EMAILS)
  await threshold(page, "30 jours").focus()
  await page.keyboard.press("ArrowRight")
  await expect(threshold(page, "60 jours")).toBeChecked()
  await page.keyboard.press("ArrowRight")
  await expect(threshold(page, "80 jours")).toBeFocused()
  await expect(threshold(page, "80 jours")).toBeChecked()
  // The second one waits for the answer to the first one.
  expect(sent).toEqual([{ threshold_days: 60 }])
  letGo()
  await expect(toast(page, "Enregistré")).toBeVisible()
  await expect(toast(page, "Enregistré")).toHaveCount(1)
  await expect(threshold(page, "80 jours")).toBeChecked()
  expect(sent).toEqual([{ threshold_days: 60 }, { threshold_days: 80 }])
  expect(await settingsOf(page)).toMatchObject({ threshold_days: 80 })
})

test("what is typed while the threshold is being saved stays", async ({
  page,
}) => {
  await openSettings(page, 20)
  await turnOn(page)
  await threshold(page, "Autre").click()
  await myThreshold(page).fill("30")
  const letGo = await holdAnswer(page, "PATCH", MY_EMAILS)
  await myThreshold(page).press("Enter")
  await myThreshold(page).press("0")
  letGo()
  await expect(toast(page, "Enregistré")).toBeVisible()
  await expect(myThreshold(page)).toHaveValue("300")
  await expect(myThreshold(page)).toBeFocused()

  // Another device chooses one of the three meanwhile.
  await callApi(page, "PATCH", "/users/me/restock-emails", {
    threshold_days: 60,
  })
  await comeBack(page)
  await expect(section(page)).toContainText(/(Ce|Demain) matin/)
  await expect(myThreshold(page)).toHaveValue("300")

  // Someone who went on elsewhere is not brought back.
  await myThreshold(page).fill("80")
  const letGoAgain = await holdAnswer(page, "PATCH", MY_EMAILS)
  await myThreshold(page).press("Enter")
  await page.getByLabel("Nom d'utilisateur").focus()
  letGoAgain()
  await expect(threshold(page, "80 jours")).toBeChecked()
  await expect(myThreshold(page)).toHaveCount(0)
  await expect(page.getByLabel("Nom d'utilisateur")).toBeFocused()
})

test("a setting never goes back and forth while it is saved", async ({
  page,
}) => {
  await openSettings(page, 20)
  await byEmail(page).evaluate((one) => {
    const states: string[] = []
    Object.assign(window, { states })
    new MutationObserver(() =>
      states.push(one.getAttribute("aria-checked")!)
    ).observe(one, { attributes: true, attributeFilter: ["aria-checked"] })
  })
  await turnOn(page)
  const states = await page.evaluate(
    () => (window as unknown as { states: string[] }).states
  )
  expect(states).toEqual(["true"])
})

test("a threshold that was typed is not lost by leaving", async ({ page }) => {
  await openSettings(page)
  await turnOn(page)
  await threshold(page, "Autre").click()
  const leave = () =>
    page.getByRole("link", { name: "Accueil", exact: true }).click()

  await myThreshold(page).fill("45")
  await leave()
  await expect(question(page)).toContainText("Quitter sans enregistrer ?")
  await button(page, "Rester").click()
  await expect(myThreshold(page)).toHaveValue("45")

  // What was typed goes with the field.
  await threshold(page, "80 jours").click()
  await expect(toast(page, "Enregistré")).toBeVisible()
  await leave()
  await expect(page).toHaveURL("/")
})

test("when the API does not answer, everything comes back as it was", async ({
  page,
}) => {
  await openSettings(page)
  await turnOn(page)

  await page.route(`${API}/users/me/restock-emails`, (route) =>
    route.request().method() === "PATCH" ? route.abort() : route.fallback()
  )
  await threshold(page, "80 jours").click()
  await expect(toast(page, OFFLINE)).toBeVisible()
  await expect(threshold(page, "30 jours")).toBeChecked()

  await threshold(page, "Autre").click()
  await myThreshold(page).fill("80")
  await myThreshold(page).press("Enter")
  await expect(toast(page, OFFLINE).nth(1)).toBeVisible()
  await expect(myThreshold(page)).toHaveValue("80")

  await byEmail(page).click()
  await expect(toast(page, OFFLINE).nth(2)).toBeVisible()
  await expect(byEmail(page)).toBeChecked()
  await expect(threshold(page, "30 jours")).toBeChecked()
})

test("without its settings, the section offers to try again", async ({
  page,
}) => {
  await openSettings(page)
  await page.route(`${API}/users/me/restock-emails`, (route) => route.abort())
  await page.reload()
  await expect(section(page).getByRole("alert")).toContainText(OFFLINE)
  await expect(
    page.getByRole("switch", { name: "Rappels de stock sur le site" })
  ).toBeVisible()

  await page.unroute(`${API}/users/me/restock-emails`)
  await section(page).getByRole("button", { name: "Réessayer" }).click()
  await expect(byEmail(page)).toBeEnabled()
})

test("an address that has just been corrected turns the switch off", async ({
  page,
}) => {
  await openSettings(page)
  await page.route(`${API}/users/me/restock-emails`, (route) =>
    route.request().method() === "PATCH"
      ? route.fulfill({ status: 409, json: { code: "email_not_verified" } })
      : route.fallback()
  )
  await page.route(`${API}/users/me`, async (route) => {
    const response = await route.fetch()
    const me = await response.json()
    await route.fulfill({ json: { ...me, email_verified: false } })
  })
  await byEmail(page).click()
  await expect(
    toast(page, "Confirme d'abord ton adresse e-mail.")
  ).toBeVisible()
  await expect(byEmail(page)).toBeDisabled()
  await expect(byEmail(page)).not.toBeChecked()
})

test("the e-mails follow the language of the site", async ({ page }) => {
  await openSettings(page)
  await turnOn(page)
  expect(await settingsOf(page)).toMatchObject({ language: "fr" })

  // The first answer is slow: the next choices wait for it, and the last one wins.
  const sent = countEdits(page)
  const letGo = await holdAnswer(page, "PATCH", MY_EMAILS)
  await page.getByRole("radio", { name: "English" }).click()
  await page.getByRole("radio", { name: "Français" }).click()
  await page.getByRole("radio", { name: "English" }).click()
  await page.getByRole("radio", { name: "Français" }).click()
  await expect.poll(() => settingsOf(page)).toMatchObject({ language: "en" })
  expect(sent).toEqual([{ language: "en" }])
  letGo()
  await expect
    .poll(() => settingsOf(page))
    .toMatchObject({ language: "fr", enabled: true })
  expect(sent.at(-1)).toEqual({ language: "fr" })
  await page.getByRole("radio", { name: "English" }).click()
  await expect.poll(() => settingsOf(page)).toMatchObject({ language: "en" })

  await page.goto("/")
  await page.getByRole("button", { name: /profile menu/ }).click()
  await page.getByRole("menuitemradio", { name: "FR" }).click()
  await expect
    .poll(() => settingsOf(page))
    .toMatchObject({ language: "fr", enabled: true })
})

test("the settings say when the calendar is connected, and change its address", async ({
  page,
}) => {
  await openSettings(page, 20)
  await turnOn(page)
  const { calendar } = await settingsOf(page)
  const apiUrl = await page.evaluate(
    () => (window as unknown as { wdawt: { apiUrl: string } }).wdawt.apiUrl
  )
  const read = (token: string) =>
    page.request.get(`${apiUrl}/calendars/${token}.ics`)
  const add = section(page).getByRole("link", {
    name: "Ajouter à mon calendrier",
  })
  const another = section(page).getByRole("link", {
    name: "Relier un autre appareil",
  })
  const address = `/calendar#token=${calendar!.token}`
  await expect(add).toHaveAttribute("href", address)

  // As a calendar does.
  expect((await read(calendar!.token)).ok()).toBe(true)
  await comeBack(page)
  await expect(another).toHaveAttribute("href", address)
  await expect(section(page)).toContainText("Relié")
  await expect(section(page)).toContainText(
    "Pas de rappel pour l'instant. Il se met à jour tout seul."
  )
  await runJob(page, "restock-emails")
  await comeBack(page)
  const day = inFrench(dayInParis(-13), LONG_DAY)
  await expect(section(page)).toContainText(
    `Prochain rappel : ${day}. Il se met à jour tout seul.`
  )

  const change = button(page, "Changer l'adresse secrète")
  await change.click()
  await expect(question(page)).toContainText("L'ancienne ne marchera plus")
  await expect(button(page, "Annuler")).toBeFocused()
  await button(page, "Annuler").click()
  await expect(change).toBeFocused()

  await change.click()
  await button(page, "Changer l'adresse").click()
  await expect(toast(page, "Adresse changée")).toBeVisible()
  await expect(question(page)).toBeHidden()
  await expect(add).toBeFocused()
  await expect(add).not.toHaveAttribute("href", address)
  expect((await read(calendar!.token)).status()).toBe(404)
  const { calendar: next } = await settingsOf(page)
  await expect(add).toHaveAttribute("href", `/calendar#token=${next!.token}`)
})

test("the e-mail leads to the calendar, which follows the purchases", async ({
  browser,
  page,
}) => {
  const { email } = await openSettings(page, 20, 25, 200)
  await turnOn(page)
  await runJob(page, "restock-emails")
  const [{ links }] = await emailsOf(page, email, 2)
  const address = links.find((link) => link.includes("/calendar#token="))!

  // On a phone where nobody is logged in.
  const context = await browser.newContext({ locale: "fr-FR" })
  const phone = await context.newPage()
  await phone.goto(address)
  const main = phone.getByRole("main")
  const day = phone.getByRole("time")
  await expect(main).toContainText("Pour 20 jours, Pour 25 jours")
  await expect(main).not.toContainText("200")
  // A week before the first one runs out.
  await expect(day).toHaveAttribute("datetime", dayInParis(-13))

  await test.step("the file does not follow", async () => {
    await button(phone, "Ça ne marche pas ?").click()
    const [file] = await Promise.all([
      phone.waitForEvent("download"),
      phone.getByRole("link", { name: "Télécharger" }).click(),
    ])
    expect(file.suggestedFilename()).toMatch(/\.ics$/)
    const text = readFileSync(await file.path(), "utf8")
    expect(text).toContain("BEGIN:VEVENT")
    expect(text).toContain(
      `DTSTART;VALUE=DATE:${dayInParis(-13).replaceAll("-", "")}`
    )
    await expect(
      toast(phone, "Fichier téléchargé : ouvre-le pour ajouter l'événement")
    ).toBeVisible()
    await comeBack(page)
    await expect(section(page)).toContainText(
      `Tu as ajouté le fichier du ${inFrench(dayInParis(-13), LONG_DAY)}`
    )

    const supplements = await callApi<{ id: string; name: string }[]>(
      page,
      "GET",
      "/users/me/supplements"
    )
    const first = supplements.find(({ name }) => name === "Pour 20 jours")!
    await buy(page, first.id, 100)
    await comeBack(phone)
    await expect(phone.getByRole("heading", { level: 1 })).toHaveText(
      "Mettre mon calendrier à jour"
    )
    await expect(main).toContainText(
      `indique encore le ${inFrench(dayInParis(-13), LONG_DAY)}`
    )
    await expect(day).toHaveAttribute("datetime", dayInParis(-18))
    await expect(main).not.toContainText("Pour 20 jours")
  })

  await test.step("the calendar that subscribes does", async () => {
    await phone.getByRole("link", { name: /^Apple Calendrier/ }).click()
    // What the calendar asks once the member accepts.
    const calendar = await phone
      .getByRole("link", { name: "Ouvrir Apple Calendrier" })
      .getAttribute("href")
    const answer = await page.request.get(calendar!.replace(/^webcal/, "http"))
    expect(await answer.text()).toContain("Pour 25 jours")
    await expect(phone.getByRole("heading", { level: 1 })).toHaveText(
      "Mon calendrier",
      { timeout: 10_000 }
    )
    await comeBack(page)
    await expect(section(page)).toContainText("Relié")
  })

  await test.step("the former address stops working", async () => {
    await button(page, "Changer l'adresse secrète").click()
    await button(page, "Changer l'adresse").click()
    await expect(toast(page, "Adresse changée")).toBeVisible()
    await comeBack(phone)
    await expect(phone.getByRole("heading", { level: 1 })).toHaveText(
      "Ce lien ne marche plus"
    )
  })
  await context.close()
})

test.describe("on a tablet", () => {
  test.use({ viewport: { width: 768, height: 1024 } })

  test("no setting leaves its panel, in both languages", async ({ page }) => {
    await openSettings(page, 20)
    await turnOn(page)
    for (const language of ["Français", "English"]) {
      await page.getByRole("radio", { name: language }).click()
      await expect(page.locator("html")).toHaveAttribute(
        "lang",
        language === "English" ? "en" : "fr"
      )
      const width = await page.evaluate(
        () => document.documentElement.scrollWidth
      )
      expect(width).toBe(768)
      const panel = (await page
        .getByRole("radiogroup", {
          name: /^(Seuil|Threshold)$/,
        })
        .locator("xpath=ancestor::section/div[2]")
        .boundingBox())!
      const last = (await page
        .getByRole("radio", { name: /^(Autre|Other)$/ })
        .boundingBox())!
      expect(last.x + last.width).toBeLessThan(panel.x + panel.width - 20)
    }
  })
})

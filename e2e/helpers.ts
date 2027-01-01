import { execFileSync } from "node:child_process"

import {
  expect,
  type BrowserContext,
  type Locator,
  type Page,
} from "@playwright/test"

import type { Config } from "../src/lib/config.ts"

export const API = "**/api/v1"
export const PASSWORD = "un long mot de passe"

export const menu = (page: Page) =>
  page.getByRole("button", { name: "Ouvrir le menu du profil" })

/** Creates an account from the page that is open, and gives its name. */
export async function signUp(
  page: Page
): Promise<{ name: string; email: string }> {
  const name = `Test ${crypto.randomUUID().slice(0, 13)}`
  const email = `${crypto.randomUUID()}@example.com`
  await page.getByLabel("Nom d'utilisateur").fill(name)
  await page.getByLabel("E-mail").fill(email)
  await page.getByLabel("Mot de passe", { exact: true }).fill(PASSWORD)
  await page.getByRole("button", { name: "Créer mon compte" }).click()
  await expect(menu(page)).toBeVisible()
  return { name, email }
}

export async function logIn(page: Page, email: string, password = PASSWORD) {
  await page.getByLabel("E-mail").fill(email)
  await page.getByLabel("Mot de passe", { exact: true }).fill(password)
  await page.getByRole("button", { name: "Se connecter" }).click()
}

export async function logOut(page: Page) {
  await menu(page).click()
  await page.getByRole("menuitem", { name: "Se déconnecter" }).click()
  await expect(page).toHaveURL("/login")
}

/** The API refuses these tokens, as it does after 15 minutes, or 30 days for the second one. */
export async function spoil(page: Page, ...names: string[]) {
  await page.evaluate((names) => {
    const tokens = JSON.parse(localStorage.getItem("wdawt-session")!)
    for (const name of names) tokens[name] = "expired"
    localStorage.setItem("wdawt-session", JSON.stringify(tokens))
  }, names)
}

export function countCalls(context: BrowserContext, path: string): string[] {
  const calls: string[] = []
  context.on("response", (response) => {
    const isOptions = response.request().method() === "OPTIONS"
    if (response.url().endsWith(path) && !isOptions) {
      calls.push(`${response.status()}`)
    }
  })
  return calls
}

/** For the tests that are not about the other fields. */
export const SUPPLEMENT = {
  dose_amount: 2,
  dose_unit: "capsule",
  intakes_per_day: 1,
  weekdays: [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ],
}

/** Asks something to the API for the member who is logged in, without the pages. */
export async function callApi<Answer>(
  page: Page,
  method: string,
  path: string,
  body?: object
): Promise<Answer> {
  return page.evaluate(
    async ({ method, path, body }) => {
      const { apiUrl } = (window as unknown as { wdawt: Config }).wdawt
      const { access_token } = JSON.parse(
        localStorage.getItem("wdawt-session")!
      )
      const response = await fetch(`${apiUrl}/api/v1${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${access_token}`,
          "Content-Type": "application/json",
        },
        body: body && JSON.stringify(body),
      })
      if (!response.ok) throw new Error(await response.text())
      return response.status === 204 ? undefined : response.json()
    },
    { method, path, body }
  )
}

/** On the home page, with how many there are. */
export const members = (page: Page) =>
  page.getByRole("main").getByRole("heading", { name: /^Membres/ })

/** A new member with some supplements, seen by a visitor. */
export async function visitProfile(page: Page, ...supplements: object[]) {
  await page.goto("/register")
  const { name } = await signUp(page)
  const { id } = await callApi<{ id: string }>(page, "GET", "/users/me")
  const added: { id: string }[] = []
  for (const supplement of supplements) {
    added.push(
      await callApi(page, "POST", "/supplements", {
        ...SUPPLEMENT,
        ...supplement,
      })
    )
  }
  await logOut(page)
  await page.goto("/")
  await expect(members(page)).toBeVisible()
  await page.goto(`/users/${id}`)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name)
  return { id, name, supplements: added }
}

/** The day in Paris, or some days before it, as the API writes it. */
export function dayInParis(daysAgo = 0): string {
  const today = new Date().toLocaleDateString("sv-SE", {
    timeZone: "Europe/Paris",
  })
  // In UTC, where every day has 24 hours.
  const day = new Date(today)
  day.setUTCDate(day.getUTCDate() - daysAgo)
  return day.toISOString().slice(0, 10)
}

/** The year of a day, which the site only writes when it is not the one of today. */
export const otherYear = (day: string, today = dayInParis()) =>
  day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric"

/** « 1er janvier 2027 »: French does not say « 1 ». */
export function inFrench(
  day: string,
  options: Intl.DateTimeFormatOptions
): string {
  return new Date(day)
    .toLocaleDateString("fr-FR", { timeZone: "UTC", ...options })
    .replace(/(?<!\d)1(?!\d)/, "1er")
}

export async function buy(
  page: Page,
  supplementId: string,
  quantity: number,
  purchased_on = dayInParis()
) {
  const purchase = { purchased_on, quantity }
  await callApi(page, "POST", `/supplements/${supplementId}/restocks`, purchase)
}

/**
 * The API stops by itself after 60 links a day to confirm an address, and the other tests reach this
 * limit. Starts the day again, in the database of `docker compose up`.
 */
export function renewEmails() {
  const command = "compose exec -T postgres psql -U wdawt -d wdawt -c"
  execFileSync("docker", [...command.split(" "), "DELETE FROM daily_emails"], {
    stdio: "pipe",
  })
}

/** Keeps the next answer of the API, as a slow network does. Gives what lets it go. */
export async function holdAnswer(
  page: Page,
  method: string,
  url: RegExp
): Promise<() => void> {
  let letGo = () => {}
  const isFree = new Promise<void>((resolve) => (letGo = resolve))
  let isHeld = false
  await page.route(url, async (route) => {
    if (isHeld || route.request().method() !== method) return route.fallback()
    isHeld = true
    const response = await route.fetch()
    await isFree
    await route.fulfill({ response })
  })
  return () => letGo()
}

/** The mailbox of `docker compose up`, which receives every e-mail of the API. */
const MAILBOX = "http://localhost:8125/api/v1"

type Message = { ID: string; Subject: string }

/** Waits for the e-mails that someone received, and gives them, the last one first. */
export async function emailsOf(page: Page, email: string, count: number) {
  const query = new URLSearchParams({ query: `to:"${email}"` })
  let messages: Message[] = []
  await expect(async () => {
    const answer = await page.request.get(`${MAILBOX}/search?${query}`)
    messages = (await answer.json()).messages
    expect(messages).toHaveLength(count)
  }).toPass({ timeout: 10_000 })
  return Promise.all(
    messages.map(async ({ ID, Subject }) => {
      const answer = await page.request.get(`${MAILBOX}/message/${ID}`)
      const { Text } = (await answer.json()) as { Text: string }
      // The address in the e-mail is the one of this site.
      const links = Text.match(/http:\/\/localhost:3000\S+/g) ?? []
      return { subject: Subject, link: links[0] ?? "", links }
    })
  )
}

/** A new member who has opened the link of their first e-mail, back on the page that was open. */
export async function signUpAndConfirm(page: Page) {
  const member = await signUp(page)
  const url = page.url()
  const [{ link }] = await emailsOf(page, member.email, 1)
  await page.goto(link)
  await page.getByRole("button", { name: "Confirmer mon adresse" }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Adresse confirmée"
  )
  await page.goto(url)
  return member
}

/** The band under the bar of a member whose address is not confirmed yet. */
export const reminder = (page: Page) =>
  page.getByRole("status").filter({ hasText: "ton adresse" })

let adminEmail: string | undefined

/** Goes to a page as an admin. */
export async function visitAsAdmin(page: Page, path: string) {
  adminEmail ??= createAdmin()
  await page.goto(`/login?${new URLSearchParams({ next: path })}`)
  await logIn(page, adminEmail)
  await expect(page).toHaveURL(path)
}

/** An admin, for all the tests of this process. Only the command line of the API creates one. */
function createAdmin(): string {
  const id = crypto.randomUUID()
  const email = `${id}@example.com`
  const command =
    "compose exec -T api python -m src.entrypoints.cli create-admin"
  const username = `Test ${id.slice(0, 13)}`
  execFileSync(
    "docker",
    [...command.split(" "), "--email", email, "--username", username],
    // It asks for the password twice.
    { input: `${PASSWORD}\n${PASSWORD}\n`, stdio: "pipe" }
  )
  return email
}

/** Creates the reminders of everyone at once, as the API does every day at 8:00. */
export const sendReminders = (page: Page) => runJob(page, "restock-reminders")

/** Does for everyone at once what the API does every day. */
export async function runJob(
  page: Page,
  job: "restock-reminders" | "restock-emails"
) {
  adminEmail ??= createAdmin()
  const apiUrl = await page.evaluate(
    () => (window as unknown as { wdawt: Config }).wdawt.apiUrl
  )
  const { request } = page
  const session = await request.post(`${apiUrl}/api/v1/auth/login`, {
    data: { email: adminEmail, password: PASSWORD },
  })
  const { access_token } = await session.json()
  const answer = await request.post(`${apiUrl}/api/v1/admin/jobs/${job}`, {
    headers: { Authorization: `Bearer ${access_token}` },
  })
  expect(answer.ok()).toBe(true)
}

/**
 * Until the dialog stays in place. Before that, Playwright may scroll what is inside to reach a
 * button that is still moving.
 */
export async function waitForOpening(
  page: Page,
  role: "dialog" | "menu" = "dialog"
) {
  await page.getByRole(role).waitFor()
  await page.waitForFunction(
    () =>
      !document.querySelector("[data-starting-style]") &&
      document.getAnimations().every(({ playState }) => playState !== "running")
  )
}

/** Pulls down with a finger what comes from the bottom of a phone. */
export async function pullDown(drawer: Locator) {
  const page = drawer.page()
  await waitForOpening(page)
  const { x, y, width, height } = (await drawer.boundingBox())!
  const finger = await page.context().newCDPSession(page)
  const touch = (type: "touchStart" | "touchMove", top: number) =>
    finger.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: [{ x: x + width / 2, y: y + top }],
    })
  await touch("touchStart", 40)
  // Far enough to count even when the finger is slow.
  for (let top = 60; top < height * 0.9; top += 40)
    await touch("touchMove", top)
  await finger.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  })
}

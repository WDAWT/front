import { expect, type BrowserContext, type Page } from "@playwright/test"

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
  days_per_week: 7,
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
      return response.json()
    },
    { method, path, body }
  )
}

import { expect, type Page } from "@playwright/test"

import { callApi, signUp, SUPPLEMENT } from "./helpers.ts"

// What the tests of `/me` look for.

export type Supplement = { id: string; image_url: string | null }

export const sheet = (page: Page, name = "Zinc") =>
  page.getByRole("dialog", { name })
export const form = (page: Page) =>
  page.getByRole("dialog", { name: /^(Ajouter un|Modifier le) complément$/ })
export const question = (page: Page) =>
  page.getByRole("alertdialog", { name: /\?$/ })
export const toast = (page: Page, text: string) =>
  page.getByRole("region", { name: "Notifications" }).getByText(text)
export const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true })
export const card = (page: Page, name: string) =>
  page.getByRole("main").getByRole("link", { name })

/** A new member on their own page, with some supplements. */
export async function openMyProfile(page: Page, ...supplements: object[]) {
  await page.goto("/register")
  await signUp(page)
  const added: Supplement[] = []
  for (const supplement of supplements) {
    added.push(
      await callApi(page, "POST", "/supplements", {
        ...SUPPLEMENT,
        ...supplement,
      })
    )
  }
  await page.goto("/me")
  await expect(card(page, "Ajouter un complément")).toBeVisible()
  return added
}

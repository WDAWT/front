import { expect, test, type Page } from "@playwright/test"

import {
  API,
  emailsOf,
  logIn,
  PASSWORD,
  renewEmails,
  signUp,
} from "./helpers.ts"
import { toast } from "./my-page.ts"

test.use({ locale: "fr-FR" })

test.beforeEach(renewEmails)

const NEW_PASSWORD = "encore plus long que le premier"

/** From the login page, for the address that is typed there. */
async function forgetPassword(page: Page, email: string) {
  await page.goto("/login")
  await page.getByLabel("E-mail").fill(email)
  await page.getByRole("link", { name: "Mot de passe oublié ?" }).click()
  await expect(page.getByLabel("E-mail")).toHaveValue(email)
  await page.getByRole("button", { name: "Envoyer le lien" }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Regarde tes e-mails"
  )
}

async function chooseNewPassword(page: Page, password = NEW_PASSWORD) {
  await page.getByLabel("Nouveau mot de passe", { exact: true }).fill(password)
  await page.getByRole("button", { name: "Changer le mot de passe" }).click()
}

test("someone who forgot their password chooses another one with the link they receive", async ({
  browser,
  page,
}) => {
  await page.goto("/register")
  const { email } = await signUp(page)

  const phone = await (await browser.newContext()).newPage()
  await forgetPassword(phone, email)
  await expect(phone.getByRole("main")).toContainText(
    `Si un compte existe avec ${email}, un lien vient de partir.`
  )
  // After the one that confirms the address.
  const [{ link }] = await emailsOf(phone, email, 2)
  expect(link).toContain("/reset-password#token=")

  await phone.goto(link)
  await chooseNewPassword(phone, "court")
  await expect(
    phone.getByLabel("Nouveau mot de passe", { exact: true })
  ).toHaveAccessibleDescription("Il faut au moins 8 caractères.")
  await chooseNewPassword(phone)
  await expect(phone).toHaveURL("/login")
  await expect(phone.getByRole("status")).toHaveText(
    "Mot de passe changé. Connecte-toi avec le nouveau."
  )

  // The other device is logged out too, as soon as its access must be renewed.
  await page.evaluate(() => {
    const tokens = JSON.parse(localStorage.getItem("wdawt-session")!)
    tokens.access_token = "expired"
    localStorage.setItem("wdawt-session", JSON.stringify(tokens))
  })
  await page.goto("/me")
  await expect(page).toHaveURL("/login?next=%2Fme")

  await logIn(phone, email)
  await expect(phone.getByRole("alert")).toHaveText(
    "E-mail ou mot de passe incorrect."
  )
  await logIn(phone, email, NEW_PASSWORD)
  await expect(phone).toHaveURL("/")

  // The link has served. Someone logged in can open it too.
  await phone.goto(link)
  await chooseNewPassword(phone)
  await expect(phone.getByRole("heading", { level: 1 })).toHaveText(
    "Ce lien ne marche plus"
  )
  await expect(phone.getByRole("heading", { level: 1 })).toBeFocused()
  await phone.getByRole("link", { name: "Recevoir un nouveau lien" }).click()
  await expect(phone).toHaveURL("/forgotten-password")
})

test("nobody learns who has an account, and nothing is sent to a stranger", async ({
  page,
}) => {
  const email = `${crypto.randomUUID()}@example.com`
  await forgetPassword(page, email)
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused()

  await page.getByRole("button", { name: "Renvoyer le lien" }).click()
  await expect(toast(page, "Demande envoyée")).toBeVisible()
  await page.getByRole("button", { name: "Changer d'adresse" }).click()
  await expect(page.getByLabel("E-mail")).toHaveValue(email)
  await emailsOf(page, email, 0)
})

test("changing the password logs out the member who opens the link", async ({
  page,
}) => {
  await page.goto("/register")
  const { email } = await signUp(page)
  await page.goto("/settings")
  await page
    .getByRole("button", { name: "Mot de passe actuel oublié ?" })
    .click()
  await expect(toast(page, `Lien envoyé à ${email}`)).toBeVisible()

  const [{ link }] = await emailsOf(page, email, 2)
  await page.goto(link)
  await chooseNewPassword(page)
  await expect(page).toHaveURL("/login")

  // The session is over for good: the other pages say so too.
  await page
    .getByRole("link", { name: "Voir les membres sans me connecter" })
    .click()
  await expect(page).toHaveURL("/")
  await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible()
})

test("a link that is not whole says so at once", async ({ page }) => {
  await page.goto("/reset-password")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Ce lien ne marche plus"
  )
  await page.goto("/confirm-email#token=")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Ce lien ne marche plus"
  )
  await page.goto("/confirm-email#token=unknown")
  await page.getByRole("button", { name: "Confirmer mon adresse" }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Ce lien ne marche plus"
  )
  await page.getByRole("link", { name: "Se connecter" }).click()
  await expect(page).toHaveURL("/login")
})

test("when the site cannot send any more e-mails, the page says so", async ({
  page,
}) => {
  await page.route(`${API}/auth/forgotten-password`, (route) =>
    route.fulfill({ status: 429, json: { code: "email_quota_reached" } })
  )
  await page.goto("/forgotten-password")
  await page.getByLabel("E-mail").fill("alice@example.com")
  await page.getByRole("button", { name: "Envoyer le lien" }).click()
  await expect(page.getByRole("alert")).toHaveText(
    "Le site ne peut plus envoyer d'e-mails aujourd'hui. Réessaie demain."
  )
})

test("the e-mails come in the language of the site", async ({ page }) => {
  await page.goto("/register")
  await page.getByRole("button", { name: "Changer de langue" }).click()
  const email = `${crypto.randomUUID()}@example.com`
  await page
    .getByLabel("Username")
    .fill(`Test ${crypto.randomUUID().slice(0, 13)}`)
  await page.getByLabel("E-mail").fill(email)
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
  await page.getByRole("button", { name: "Create my account" }).click()
  await expect(
    page.getByRole("button", { name: "Send me a link" })
  ).toBeVisible()

  const [{ subject }] = await emailsOf(page, email, 1)
  expect(subject).toMatch(/confirm your/i)
})

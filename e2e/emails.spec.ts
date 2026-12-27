import { expect, test, type Page } from "@playwright/test"

import {
  API,
  callApi,
  emailsOf,
  logIn,
  logOut,
  menu,
  PASSWORD,
  reminder,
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
  await expect(phone.getByRole("heading", { level: 1 })).toBeFocused()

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
  // The API does not say if a link left.
  await expect(toast(page, "Demande envoyée")).toBeVisible()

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

test("a new member confirms their address from another device", async ({
  browser,
  page,
}) => {
  await page.goto("/register")
  const { email } = await signUp(page)
  await expect(reminder(page)).toContainText(`Confirme ton adresse ${email}`)

  const [{ subject, link }] = await emailsOf(page, email, 1)
  expect(subject).toMatch(/confirme/i)
  const phone = await (await browser.newContext()).newPage()
  await phone.goto(link)
  // Opening it is not enough: some mailboxes open the links by themselves.
  expect(
    await callApi<{ email_verified: boolean }>(page, "GET", "/users/me")
  ).toMatchObject({ email_verified: false })
  await phone.getByRole("button", { name: "Confirmer mon adresse" }).click()
  await expect(phone.getByRole("heading", { level: 1 })).toHaveText(
    "Adresse confirmée"
  )
  await expect(phone.getByRole("heading", { level: 1 })).toBeFocused()
  // The link has served: it is not in the address any more.
  await expect(phone).toHaveURL("/confirm-email")
  await phone.reload()
  await expect(phone.getByRole("heading", { level: 1 })).toHaveText(
    "Adresse confirmée"
  )

  // What takes the place of the button is not for the second click of a double click.
  const goHome = phone.getByRole("link", { name: "Aller à l'accueil" })
  await goHome.hover()
  await phone.mouse.down({ clickCount: 2 })
  await phone.mouse.up({ clickCount: 2 })
  await expect(phone).toHaveURL("/confirm-email")
  await goHome.click()
  await expect(phone).toHaveURL("/")

  // The page did not know: asking for another link tells it.
  await page.getByRole("button", { name: "Recevoir un lien" }).click()
  await expect(toast(page, "Ton adresse est déjà confirmée.")).toBeVisible()
  await expect(reminder(page)).toBeHidden()
  await page.goto("/settings?fix-email")
  await expect(
    page.getByLabel("E-mail", { exact: true })
  ).toHaveAccessibleDescription(
    "Sert à te connecter. Il ne peut plus être changé."
  )
  await expect(page.getByText("Confirmé", { exact: true })).toBeVisible()
  await expect(page.getByRole("dialog")).toBeHidden()
})

test("the band sends another link, until there are too many", async ({
  page,
}) => {
  await page.goto("/register")
  const { email } = await signUp(page)

  await page.getByRole("button", { name: "Recevoir un lien" }).focus()
  await page.keyboard.press("Enter")
  await expect(page.getByText(`Lien envoyé à ${email}.`)).toBeVisible()
  await expect(
    page.getByRole("status").filter({ hasText: "Lien envoyé" })
  ).toBeFocused()
  // On the other pages too.
  await menu(page).click()
  await page.getByRole("menuitem", { name: "Modifier mon profil" }).click()
  await expect(page.getByText(`Lien envoyé à ${email}.`)).toBeVisible()
  await emailsOf(page, email, 2)

  // Beside the address. The restock e-mails have another one.
  const ask = page
    .getByRole("main")
    .getByRole("button", { name: "Recevoir un lien" })
    .first()
  await ask.click()
  await emailsOf(page, email, 3)
  await ask.click()
  await expect(toast(page, "Tu as déjà reçu plusieurs liens.")).toBeVisible()
  await emailsOf(page, email, 3)
})

test("a member who mistyped their address corrects it", async ({ page }) => {
  await page.goto("/register")
  const { email } = await signUp(page)
  const [{ link: oldLink }] = await emailsOf(page, email, 1)
  const right = `right-${email}`

  await page.getByRole("link", { name: "Corriger l'adresse" }).click()
  await expect(page).toHaveURL("/settings?fix-email")
  const dialog = page.getByRole("dialog", { name: "Corriger mon adresse" })
  await expect(dialog.getByLabel("Nouvelle adresse e-mail")).toHaveValue(email)

  await dialog.getByLabel("Nouvelle adresse e-mail").fill(right)
  await dialog.getByLabel("Mot de passe actuel").fill("not this one")
  await dialog.getByRole("button", { name: "Enregistrer" }).click()
  await expect(
    dialog.getByLabel("Mot de passe actuel")
  ).toHaveAccessibleDescription("Ce n'est pas ton mot de passe actuel.")
  await dialog.getByLabel("Mot de passe actuel").fill(PASSWORD)
  await dialog.getByRole("button", { name: "Enregistrer" }).click()

  await expect(toast(page, `Lien envoyé à ${right}`)).toBeVisible()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL("/settings")
  await expect(page.getByLabel("E-mail", { exact: true })).toHaveValue(right)
  await expect(reminder(page)).toContainText(right)

  const [{ link }] = await emailsOf(page, right, 1)
  await page.goto(oldLink)
  await page.getByRole("button", { name: "Confirmer mon adresse" }).click()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Ce lien ne marche plus"
  )
  await page.goto(link)
  await page.getByRole("button", { name: "Confirmer mon adresse" }).click()
  await page.getByRole("link", { name: "Aller à l'accueil" }).click()
  await expect(menu(page)).toBeVisible()
  await expect(reminder(page)).toBeHidden()
  await logOut(page)
  await logIn(page, right)
  await expect(page).toHaveURL("/")
})

test("the address of someone else is refused, and one without a link is still saved", async ({
  page,
}) => {
  await page.goto("/register")
  const { email: taken } = await signUp(page)
  await logOut(page)
  await page.goto("/register")
  const { email } = await signUp(page)

  await page.goto("/settings?fix-email")
  const dialog = page.getByRole("dialog", { name: "Corriger mon adresse" })
  const field = dialog.getByLabel("Nouvelle adresse e-mail")
  await field.fill(taken)
  await dialog.getByLabel("Mot de passe actuel").fill(PASSWORD)
  await dialog.getByRole("button", { name: "Enregistrer" }).click()
  await expect(field).toHaveAccessibleDescription(
    "Un compte existe déjà avec cet e-mail."
  )

  await page.route(`${API}/users/me/email`, (route) =>
    route.fulfill({ json: { email: `new-${email}`, link_sent: false } })
  )
  await field.fill(`new-${email}`)
  await dialog.getByRole("button", { name: "Enregistrer" }).click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  await expect(toast(page, "Lien envoyé")).toBeHidden()
})

test("an address that comes back does not keep the links it had", async ({
  page,
}) => {
  await page.goto("/register")
  const { email } = await signUp(page)
  await page.getByRole("button", { name: "Recevoir un lien" }).click()
  await expect(page.getByText(`Lien envoyé à ${email}.`)).toBeVisible()

  // Without loading the page again, which would forget it.
  await menu(page).click()
  await page.getByRole("menuitem", { name: "Modifier mon profil" }).click()
  for (const address of [`other-${email}`, email]) {
    await page
      .getByRole("main")
      .getByRole("link", { name: "Corriger l'adresse" })
      .click()
    const dialog = page.getByRole("dialog", { name: "Corriger mon adresse" })
    await dialog.getByLabel("Nouvelle adresse e-mail").fill(address)
    await dialog.getByLabel("Mot de passe actuel").fill(PASSWORD)
    await dialog.getByRole("button", { name: "Enregistrer" }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByLabel("E-mail", { exact: true })).toHaveValue(
      address
    )
    await expect(reminder(page)).toContainText(
      `Confirme ton adresse ${address}`
    )
  }
})

test("an address confirmed elsewhere does not close the form without a word", async ({
  browser,
  page,
}) => {
  await page.goto("/register")
  const { email } = await signUp(page)
  await page.goto("/settings?fix-email")
  const dialog = page.getByRole("dialog", { name: "Corriger mon adresse" })
  await dialog.getByLabel("Nouvelle adresse e-mail").fill(`right-${email}`)
  await dialog.getByLabel("Mot de passe actuel").fill(PASSWORD)

  const [{ link }] = await emailsOf(page, email, 1)
  const phone = await (await browser.newContext()).newPage()
  await phone.goto(link)
  await phone.getByRole("button", { name: "Confirmer mon adresse" }).click()
  await expect(phone).toHaveURL("/confirm-email")

  // Back to this tab, which asks the API again.
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await expect(reminder(page)).toHaveCount(0)
  await expect(dialog.getByLabel("Nouvelle adresse e-mail")).toHaveValue(
    `right-${email}`
  )
  await dialog.getByRole("button", { name: "Enregistrer" }).click()
  await expect(toast(page, "Ton adresse est déjà confirmée.")).toBeVisible()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL("/settings")
})

test("only what would be lost asks before it goes", async ({ page }) => {
  await page.goto("/register")
  const { name } = await signUp(page)
  await page.goto("/settings")
  await page.getByLabel("Nom d'utilisateur").fill(`${name} bis`)

  // The name typed in the page stays under the dialog.
  await page
    .getByRole("main")
    .getByRole("link", { name: "Corriger l'adresse" })
    .click()
  const dialog = page.getByRole("dialog", { name: "Corriger mon adresse" })
  await dialog.getByRole("button", { name: "Annuler" }).click()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL("/settings")

  await page.goForward()
  await dialog.getByLabel("Nouvelle adresse e-mail").fill("other@example.com")
  await page.goBack()
  const question = page.getByRole("alertdialog")
  await question.getByRole("button", { name: "Rester" }).click()
  await expect(dialog.getByLabel("Nouvelle adresse e-mail")).toHaveValue(
    "other@example.com"
  )
  await dialog.getByRole("button", { name: "Annuler" }).click()
  await question.getByRole("button", { name: "Quitter" }).click()
  await expect(dialog).toBeHidden()

  await expect(page.getByLabel("Nom d'utilisateur")).toHaveValue(`${name} bis`)
  await page.getByRole("link", { name: "Voir mon profil" }).click()
  await question.getByRole("button", { name: "Quitter" }).click()
  await expect(page).toHaveURL("/me")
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

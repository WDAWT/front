import { expect, test } from "@playwright/test"

import {
  API,
  countCalls,
  logIn,
  logOut,
  members,
  menu,
  PASSWORD,
  signUp,
  spoil,
} from "./helpers.ts"

test.use({ locale: "fr-FR" })

test("someone signs up, finds their name in the menu, logs out and logs in again", async ({
  page,
}) => {
  await page.goto("/register")
  const { name, email } = await signUp(page)
  await expect(page).toHaveURL("/")

  await menu(page).click()
  await expect(page.getByRole("menu")).toContainText(name + email)
  await page.getByRole("menuitem", { name: "Se déconnecter" }).click()
  await expect(page).toHaveURL("/login")

  await logIn(page, email, "not this one")
  await expect(page.getByRole("alert")).toHaveText(
    "E-mail ou mot de passe incorrect."
  )
  await logIn(page, email.toUpperCase())
  await expect(page).toHaveURL("/")
  await expect(menu(page)).toBeVisible()
})

test("a visitor who asks for a page of the members logs in, or signs up, then gets it", async ({
  page,
}) => {
  await page.goto("/settings")
  await expect(page).toHaveURL("/login?next=%2Fsettings")
  await page.getByRole("link", { name: "Créer un compte" }).click()
  const { email } = await signUp(page)
  await expect(page).toHaveURL("/settings")

  await logOut(page)
  await page.goto("/me?add")
  await expect(page).toHaveURL("/login?next=%2Fme%3Fadd")
  await logIn(page, email)
  await expect(page).toHaveURL("/me?add")
  await expect(page.getByRole("heading")).toHaveText("Ajouter un complément")
})

test("logging in never leads to another site", async ({ page }) => {
  await page.goto("/register?next=//example.com")
  await signUp(page)
  await expect(page).toHaveURL("/")

  await page.goto("/login?next=https://example.com/copy")
  await expect(page).toHaveURL("/")
})

test("each mistake is written under its field, in the language of the page", async ({
  page,
}) => {
  await page.goto("/register")
  const { name, email } = await signUp(page)
  await logOut(page)
  await page.getByRole("link", { name: "Créer un compte" }).click()

  const username = page.getByLabel("Nom d'utilisateur")
  const password = page.getByLabel("Mot de passe", { exact: true })
  const submit = page.getByRole("button", { name: "Créer mon compte" })

  await submit.click()
  await expect(username).toBeFocused()
  for (const field of [username, page.getByLabel("E-mail"), password]) {
    await expect(field).toHaveAccessibleDescription("Ce champ est obligatoire.")
  }

  await username.fill(name)
  await page.getByLabel("E-mail").fill(`other-${email}`)
  await password.fill("magnes")
  await expect(password).toHaveAccessibleDescription(
    "Il faut au moins 8 caractères."
  )
  await password.fill(PASSWORD)
  await submit.click()
  await expect(username).toHaveAccessibleDescription("Ce nom est déjà pris.")
  await expect(username).toBeFocused()

  await page.getByRole("button", { name: "Changer de langue" }).click()
  await expect(page.getByLabel("Username")).toHaveAccessibleDescription(
    "This username is taken."
  )
})

test("two tabs whose access has expired at the same time both stay logged in", async ({
  context,
  page,
}) => {
  await page.goto("/register")
  await signUp(page)
  const otherTab = await context.newPage()
  // The menu is there before the profile: the calls are only counted after it.
  const profile = otherTab.waitForResponse(
    (response) =>
      response.url().endsWith("/users/me") &&
      response.request().method() === "GET"
  )
  await otherTab.goto("/")
  await (await profile).finished()

  await spoil(page, "access_token")
  const renewals = countCalls(context, "/auth/refresh")
  const profiles = countCalls(context, "/users/me")
  // The API only renews the first one once both were refused.
  await context.route(`${API}/auth/refresh`, async (route) => {
    await expect(async () => {
      expect(profiles).toEqual(["401", "401"])
    }).toPass()
    await route.continue()
  })
  await Promise.all([page.reload(), otherTab.reload()])

  await expect(async () => {
    expect(profiles).toEqual(["401", "401", "200", "200"])
  }).toPass()
  expect(renewals).toEqual(["200"])
  await expect(menu(page)).toBeVisible()
  await expect(menu(otherTab)).toBeVisible()
})

test("logging out in one tab logs the others out", async ({
  context,
  page,
}) => {
  await page.goto("/register")
  await signUp(page)
  const publicTab = await context.newPage()
  await publicTab.goto("/")
  const membersTab = await context.newPage()
  await membersTab.goto("/me")
  await expect(menu(membersTab)).toBeVisible()

  // Even when the access has expired: the API must end the session too.
  await spoil(page, "access_token")
  const endings = countCalls(context, "/auth/logout")
  await logOut(page)

  await expect(membersTab).toHaveURL("/login?next=%2Fme")
  await expect(
    publicTab.getByRole("link", { name: "Se connecter" })
  ).toBeVisible()
  await expect(async () => expect(endings).toContain("204")).toPass()

  await page.goto("/register")
  const { name } = await signUp(page)
  await expect(membersTab.getByRole("heading")).toHaveText(name)
})

test("nobody sees the profile of the member who was there before", async ({
  page,
}) => {
  await page.goto("/register")
  const { name } = await signUp(page)
  await menu(page).click()
  await expect(page.getByRole("menu")).toContainText(name)
  await page.getByRole("menuitem", { name: "Se déconnecter" }).click()

  await page.getByRole("link", { name: "Créer un compte" }).click()
  await page.route(`${API}/users/me`, (route) => route.abort())
  await signUp(page)

  await menu(page).click()
  await expect(page.getByRole("menu")).toHaveText(
    "AccueilVoir mon profilModifier mon profilMa progressionAjouter un complémentCréer un repasCréer une séanceCréer une journéeRemplir ma fiche SantéIdées et bugsLangueFRENSe déconnecter"
  )
})

test("a network error does not end the session", async ({ page }) => {
  await page.goto("/register")
  const { name } = await signUp(page)
  await spoil(page, "access_token")

  await page.route(`${API}/auth/refresh`, (route) => route.abort())
  await page.goto("/me")
  await expect(page.getByRole("alert")).toContainText(
    "Impossible de joindre le serveur."
  )
  await page.unroute(`${API}/auth/refresh`)
  await page.getByRole("button", { name: "Réessayer" }).click()

  await expect(page.getByRole("heading")).toHaveText(name)
})

test("a session that is over leads to the login page, then back", async ({
  page,
}) => {
  await page.goto("/register")
  const { email } = await signUp(page)
  await spoil(page, "access_token", "refresh_token")

  await page.goto("/me?add")
  await expect(page).toHaveURL("/login?next=%2Fme%3Fadd")
  await expect(page.getByRole("status")).toHaveText(
    "Ta session a expiré. Reconnecte-toi."
  )

  await logIn(page, email)
  await expect(page).toHaveURL("/me?add")
  await expect(page.getByRole("heading")).toHaveText("Ajouter un complément")

  await spoil(page, "access_token", "refresh_token")
  await page.goto("/")
  await expect(page).toHaveURL("/login?next=%2F")
  await page
    .getByRole("link", { name: "Voir les membres sans me connecter" })
    .click()
  await expect(page).toHaveURL("/")
  await expect(members(page)).toBeVisible()
})

test("when nothing answers, the form says it and keeps what was typed", async ({
  page,
}) => {
  await page.goto("/login")
  await page.route(`${API}/auth/login`, (route) => route.abort())
  await logIn(page, "alice@example.com")

  await expect(page.getByRole("alert")).toContainText(
    "Impossible de joindre le serveur."
  )
  await expect(page.getByLabel("E-mail")).toHaveValue("alice@example.com")
})

test("the menu works with the keyboard, and stays open when the language changes", async ({
  page,
}) => {
  await page.goto("/register")
  await signUp(page)

  await menu(page).focus()
  await page.keyboard.press("Enter")
  await expect(
    page.getByRole("menuitem", { name: "Accueil", exact: true })
  ).toBeFocused()
  await page.getByRole("menuitemradio", { name: "EN" }).press("Enter")
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect(page.getByRole("menuitemradio", { name: "EN" })).toBeChecked()

  await page.getByRole("menuitem", { name: "Edit my profile" }).press("Enter")
  await expect(page).toHaveURL("/settings")
  await expect(page.getByRole("menu")).toBeHidden()
})

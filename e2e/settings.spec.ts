import { expect, test, type Page } from "@playwright/test"

import {
  API,
  callApi,
  logIn,
  logOut,
  members,
  menu,
  PASSWORD,
  signUp,
  spoil,
} from "./helpers.ts"
import { button, question, toast } from "./my-page.ts"
import { look, takePhoto } from "./photos.ts"

test.use({ locale: "fr-FR" })

type Me = {
  id: string
  username: string
  avatar_url: string | null
  background_url: string | null
}

const NEW_PASSWORD = "un autre mot de passe"
const LIGHT = "rgb(243, 246, 245)"
const DARK = "rgb(10, 11, 11)"

const username = (page: Page) => page.getByLabel("Nom d'utilisateur")
const currentPassword = (page: Page) => page.getByLabel("Mot de passe actuel")
const newPassword = (page: Page) => page.getByLabel("Nouveau mot de passe")
const reminders = (page: Page) =>
  page.getByRole("switch", { name: "Rappels de stock sur le site" })
const avatar = (page: Page) =>
  page.getByRole("group", { name: "Photo de profil" })
const cover = (page: Page) =>
  page.getByRole("group", { name: "Image de couverture" })
const readMe = (page: Page) => callApi<Me>(page, "GET", "/users/me")

/** A new member on this page. */
async function openSettings(page: Page) {
  await page.goto("/register?next=/settings")
  const member = await signUp(page)
  await expect(username(page)).toHaveValue(member.name)
  return member
}

async function typePasswords(page: Page, current: string, next: string) {
  await currentPassword(page).fill(current)
  await newPassword(page).fill(next)
  await button(page, "Changer le mot de passe").click()
}

test("a new password logs the other devices out, and keeps this one", async ({
  browser,
  page,
}) => {
  const { name, email } = await openSettings(page)
  const otherDevice = await browser.newPage({ locale: "fr-FR" })
  await otherDevice.goto("/login")
  await logIn(otherDevice, email)
  await expect(menu(otherDevice)).toBeVisible()

  await typePasswords(page, PASSWORD, NEW_PASSWORD)
  await expect(toast(page, "Mot de passe changé")).toBeVisible()
  await expect(currentPassword(page)).toHaveValue("")
  await expect(newPassword(page)).toHaveValue("")

  // An access lasts 15 minutes. Then only a session that goes on gets another one.
  await spoil(otherDevice, "access_token")
  await otherDevice.goto("/me")
  await expect(otherDevice).toHaveURL("/login?next=%2Fme")
  await spoil(page, "access_token")
  await page.goto("/me")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name)

  await logIn(otherDevice, email)
  await expect(otherDevice.getByRole("alert")).toHaveText(
    "E-mail ou mot de passe incorrect."
  )
  await logIn(otherDevice, email, NEW_PASSWORD)
  await expect(otherDevice).toHaveURL("/me")
  await otherDevice.close()
})

test("a new password stays after a renewal that another tab had started", async ({
  context,
  page,
}) => {
  const { name } = await openSettings(page)
  const otherTab = await context.newPage()
  await otherTab.goto("/")
  await expect(menu(otherTab)).toBeVisible()

  // The API answers this renewal, then the new password ends what it gave.
  let giveBack = () => {}
  const changed = new Promise<void>((resolve) => (giveBack = resolve))
  const renewal = new Promise<void>((resolve) =>
    otherTab.route(`${API}/auth/refresh`, async (route) => {
      const response = await route.fetch()
      resolve()
      await changed
      await route.fulfill({ response })
    })
  )
  await otherTab.route(
    `${API}/users/me`,
    (route) =>
      route.fulfill({ status: 401, json: { code: "invalid_access_token" } }),
    { times: 1 }
  )
  await otherTab.reload()
  await renewal
  const answer = page.waitForResponse(`${API}/users/me/password`)
  await typePasswords(page, PASSWORD, NEW_PASSWORD)
  await (await answer).finished()
  giveBack()
  await expect(toast(page, "Mot de passe changé")).toBeVisible()
  await expect(menu(otherTab)).toBeVisible()

  await spoil(page, "access_token")
  await page.goto("/me")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name)
})

test("each mistake about the password goes under its field", async ({
  page,
}) => {
  await openSettings(page)

  await button(page, "Changer le mot de passe").click()
  await expect(currentPassword(page)).toBeFocused()
  for (const field of [currentPassword(page), newPassword(page)]) {
    await expect(field).toHaveAccessibleDescription("Ce champ est obligatoire.")
  }

  await typePasswords(page, "pas celui-ci", "magnes")
  await expect(newPassword(page)).toHaveAccessibleDescription(
    "Il faut au moins 8 caractères."
  )
  await typePasswords(page, "pas celui-ci", NEW_PASSWORD)
  await expect(currentPassword(page)).toHaveAccessibleDescription(
    "Ce n'est pas ton mot de passe actuel."
  )
  await expect(currentPassword(page)).toBeFocused()
  await expect(newPassword(page)).toHaveValue(NEW_PASSWORD)
  await expect(page).toHaveURL("/settings")

  await page.route(`${API}/users/me/password`, (route) => route.abort())
  await typePasswords(page, PASSWORD, NEW_PASSWORD)
  await expect(
    toast(page, "Impossible de joindre le serveur. Vérifie ta connexion.")
  ).toBeVisible()
  await expect(currentPassword(page)).toHaveValue(PASSWORD)
})

test("a new username is shown everywhere at once", async ({ page }) => {
  await openSettings(page)
  const me = await readMe(page)
  const members = `${API}/users?*`
  await page.route(members, (route) =>
    route.fulfill({ json: { items: [me], total: 1 } })
  )
  await page.getByRole("link", { name: "Accueil", exact: true }).click()
  await expect(page.getByRole("link", { name: me.username })).toBeVisible()
  await page.goBack()

  const isListRefreshed = page.waitForResponse(members)
  me.username = `Nouveau ${crypto.randomUUID().slice(0, 13)}`
  await username(page).fill(`  ${me.username} `)
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  await expect(username(page)).toHaveValue(me.username)
  await isListRefreshed

  await menu(page).click()
  await expect(page.getByRole("menu")).toContainText(me.username)
  await page.keyboard.press("Escape")
  // The list does not need another answer.
  await page.unroute(members)
  await page.route(members, (route) => route.abort())
  await page.getByRole("link", { name: "Accueil", exact: true }).click()
  await expect(page.getByRole("link", { name: me.username })).toBeVisible()
})

test("a username that is taken or not valid is refused under its field", async ({
  browser,
  page,
}) => {
  const someone = await browser.newPage({ locale: "fr-FR" })
  const { name: taken } = await openSettings(someone)
  await someone.close()
  const { name, email } = await openSettings(page)
  await expect(page.getByLabel("E-mail", { exact: true })).toHaveValue(email)
  await expect(page.getByLabel("E-mail", { exact: true })).toHaveAttribute(
    "readonly"
  )

  await username(page).fill("ab")
  await button(page, "Enregistrer").click()
  await expect(username(page)).toHaveAccessibleDescription(
    "Il faut de 3 à 30 caractères."
  )
  await username(page).fill(taken.toUpperCase())
  await button(page, "Enregistrer").click()
  await expect(username(page)).toHaveAccessibleDescription(
    "Ce nom est déjà pris."
  )
  await expect(username(page)).toBeFocused()
  expect((await readMe(page)).username).toBe(name)

  await page.route(`${API}/users/me`, (route) => route.abort())
  await username(page).fill("Une autre personne")
  await button(page, "Enregistrer").click()
  await expect(
    toast(page, "Impossible de joindre le serveur. Vérifie ta connexion.")
  ).toBeVisible()
  await expect(username(page)).toHaveValue("Une autre personne")
})

test("the photos change as soon as a file is chosen, and can be removed", async ({
  page,
}) => {
  await openSettings(page)
  await expect(button(page, "Retirer")).toHaveCount(0)
  const photo = await takePhoto(page)

  await avatar(page).locator("input").setInputFiles(photo)
  await expect(avatar(page).locator("img")).toBeVisible()
  await expect(menu(page).locator("img")).toBeVisible()
  await expect(button(page, "Retirer")).toHaveCount(1)

  await cover(page).locator("input").setInputFiles(photo)
  await expect(button(page, "Retirer")).toHaveCount(2)
  const me = await readMe(page)
  const stored = [
    { url: me.avatar_url!, width: 384, height: 512 },
    { url: me.background_url!, width: 1440, height: 1920 },
  ]
  for (const { url, width, height } of stored) {
    const image = await (await page.request.get(url)).body()
    expect(await look(page, image)).toEqual({
      width,
      height,
      left: "blue",
      right: "red",
    })
    await expect(
      page.getByRole("main").locator(`img[src="${url}"]`)
    ).toBeVisible()
  }

  await avatar(page).getByRole("button", { name: "Retirer" }).click()
  await expect(avatar(page).locator("img")).toHaveCount(0)
  await expect(menu(page).locator("img")).toHaveCount(0)
  await expect(button(page, "Retirer")).toHaveCount(1)
  await cover(page).getByRole("button", { name: "Retirer" }).click()
  await expect(button(page, "Retirer")).toHaveCount(0)
  await expect(page.getByRole("main").locator("img")).toHaveCount(0)
  expect(await readMe(page)).toMatchObject({
    avatar_url: null,
    background_url: null,
  })
})

test("a photo that is refused says why, under it", async ({ page }) => {
  await openSettings(page)
  const choose = avatar(page).locator("input")
  const alert = page.getByRole("main").getByRole("alert")

  await choose.setInputFiles({
    name: "notes.png",
    mimeType: "image/png",
    buffer: Buffer.from("not a photo"),
  })
  await expect(avatar(page).getByRole("alert")).toHaveText(
    "Cette image ne peut pas être lue. Essaie un fichier JPEG, PNG ou WebP."
  )

  await page.route(
    `${API}/users/me/avatar`,
    (route) =>
      route.fulfill({ status: 413, json: { code: "image_too_large" } }),
    { times: 1 }
  )
  await choose.setInputFiles("design/images/avatar-camille.webp")
  await expect(alert).toHaveText("Cette image dépasse 5 Mo.")

  await page.route(`${API}/users/me/avatar`, (route) => route.abort(), {
    times: 1,
  })
  await choose.setInputFiles("design/images/avatar-camille.webp")
  await expect(
    toast(page, "Impossible de joindre le serveur. Vérifie ta connexion.")
  ).toBeVisible()
  await expect(alert).toHaveCount(0)

  await choose.setInputFiles("design/images/avatar-camille.webp")
  await expect(avatar(page).locator("img")).toBeVisible()
})

test("the reminders are turned on and off at once", async ({ page }) => {
  await openSettings(page)
  await callApi(page, "PATCH", "/users/me", {
    restock_reminders_enabled: false,
  })
  await page.reload()
  await expect(reminders(page)).not.toBeChecked()
  await expect(reminders(page)).toHaveAccessibleDescription(
    "Une notification une semaine avant la fin d'un complément."
  )

  await reminders(page).press("Space")
  await expect(reminders(page)).toBeChecked()
  await expect
    .poll(() => readMe(page))
    .toMatchObject({ restock_reminders_enabled: true })
  await page.reload()
  await expect(reminders(page)).toBeChecked()

  let refuse = () => {}
  const refusal = new Promise<void>((resolve) => (refuse = resolve))
  await page.route(`${API}/users/me`, async (route) => {
    await refusal
    await route.abort()
  })
  await reminders(page).click()
  await expect(reminders(page)).not.toBeChecked()
  refuse()
  await expect(
    toast(page, "Impossible de joindre le serveur. Vérifie ta connexion.")
  ).toBeVisible()
  await expect(reminders(page)).toBeChecked()
})

test("the language and the theme apply at once, and are remembered", async ({
  page,
}) => {
  await openSettings(page)
  const choice = (name: string) => page.getByRole("radio", { name })
  const body = page.locator("body")
  await expect(choice("Français")).toBeChecked()
  await expect(choice("Système")).toBeChecked()

  await choice("Sombre").click()
  await expect(body).toHaveCSS("background-color", DARK)
  await page.reload()
  await expect(choice("Sombre")).toBeChecked()
  await expect(body).toHaveCSS("background-color", DARK)
  await page.getByRole("button", { name: "Passer en mode clair" }).click()
  await expect(choice("Clair")).toBeChecked()

  await page.emulateMedia({ colorScheme: "dark" })
  await expect(body).toHaveCSS("background-color", LIGHT)
  await choice("Système").click()
  await expect(body).toHaveCSS("background-color", DARK)
  await page.emulateMedia({ colorScheme: "light" })
  await expect(body).toHaveCSS("background-color", LIGHT)

  await choice("Français").press("ArrowRight")
  await expect(choice("English")).toBeChecked()
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Edit my profile"
  )
  await expect(choice("System")).toBeChecked()
})

/** The API says that the member has this username. */
async function answerAs(page: Page, username: string) {
  await page.route(`${API}/users/me`, async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      json: { ...(await response.json()), username },
    })
  })
  await page.reload()
  await expect(page.getByLabel("Nom d'utilisateur")).toHaveValue(username)
}

test("one member can give another name to the site", async ({ page }) => {
  const usual = "What Drugs Are We Taking"
  const other = "Support Physiologique Éthique Réalisé Manuellement"
  const name = page.getByRole("banner").getByRole("link", { name: "Accueil" })
  const joke = page.getByRole("switch", { name: "SPERM" })
  await openSettings(page)
  await answerAs(page, "Warrashy")
  await expect(name).toHaveText(usual, { useInnerText: true })
  await expect(joke).not.toBeChecked()

  await joke.click()
  await expect(name).toHaveText(other, { useInnerText: true })
  await page.reload()
  await expect(name).toHaveText(other, { useInnerText: true })
  await expect(joke).toBeChecked()
  await page.goto("/")
  await expect(name).toHaveText(other, { useInnerText: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(name).toHaveText("SPERM", { useInnerText: true })
  await page.setViewportSize({ width: 1280, height: 720 })

  // Nobody else, even in the same browser, and even with almost the same username.
  await page.goto("/settings")
  // The page has its answer: `unroute` must not come while the route still waits for the API.
  await expect(joke).toBeChecked()
  for (const username of ["warrashy", "Warrashy2"]) {
    await page.unroute(`${API}/users/me`)
    await answerAs(page, username)
    await expect(joke).toHaveCount(0)
    await expect(name).toHaveText(usual, { useInnerText: true })
  }
  await logOut(page)
  await expect(page.getByText(usual).first()).toBeVisible()
  await expect(page.getByText(other)).toHaveCount(0)
  await page.unroute(`${API}/users/me`)
})

test("the other name of the site goes away with its option", async ({
  page,
}) => {
  await openSettings(page)
  await answerAs(page, "Warrashy")
  const joke = page.getByRole("switch", { name: "SPERM" })
  const name = page.getByRole("banner").getByRole("link", { name: "Accueil" })
  await joke.click()
  await expect(name).toContainText("Support Physiologique")
  await joke.click()
  await expect(name).toHaveText("What Drugs Are We Taking", {
    useInnerText: true,
  })
  await page.reload()
  await expect(joke).not.toBeChecked()
  await expect(name).toHaveText("What Drugs Are We Taking", {
    useInnerText: true,
  })
})

test("leaving asks first when something was typed", async ({ page }) => {
  const { name } = await openSettings(page)
  const profile = page.getByRole("main").getByRole("link", {
    name: "Voir mon profil",
  })
  const title = page.getByRole("heading", { level: 1 })
  // So that there is a page before this one.
  await page.getByRole("link", { name: "Accueil", exact: true }).click()
  await menu(page).click()
  await page.getByRole("menuitem", { name: "Modifier mon profil" }).click()

  await username(page).fill("Un nom tout neuf")
  for (const leave of [() => profile.click(), () => page.goBack()]) {
    await leave()
    await expect(question(page)).toContainText("Quitter sans enregistrer ?")
    await button(page, "Rester").click()
    await expect(username(page)).toHaveValue("Un nom tout neuf")
  }
  await username(page).fill(name)
  await profile.click()
  await expect(title).toHaveText(name)
  await page.goBack()

  // Browsers fill this one by themselves.
  await currentPassword(page).fill(PASSWORD)
  await profile.click()
  await expect(title).toHaveText(name)
  await page.goBack()

  await newPassword(page).fill(NEW_PASSWORD)
  await profile.click()
  await button(page, "Quitter").click()
  await expect(title).toHaveText(name)
  await page.goBack()

  await username(page).fill(`${name}2`)
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  await profile.click()
  await expect(title).toHaveText(`${name}2`)
})

test("a deleted account leads to the members, as a visitor", async ({
  context,
  page,
}) => {
  const { email } = await openSettings(page)
  const { id } = await readMe(page)
  const otherTab = await context.newPage()
  await otherTab.goto("/me")
  await expect(menu(otherTab)).toBeVisible()
  // What was typed goes with the account.
  await username(page).fill("Un nom tout neuf")

  await button(page, "Supprimer mon compte").click()
  await expect(question(page)).toContainText("Supprimer ton compte ?")
  await expect(button(page, "Annuler")).toBeFocused()
  await button(page, "Annuler").click()
  await expect(question(page)).toBeHidden()

  await page.route(`${API}/users/me`, (route) => route.abort(), { times: 1 })
  await button(page, "Supprimer mon compte").click()
  await button(page, "Supprimer").click()
  await expect(
    toast(page, "Impossible de joindre le serveur. Vérifie ta connexion.")
  ).toBeVisible()
  await expect(question(page)).toBeVisible()
  await expect(page).toHaveURL("/settings")

  await button(page, "Supprimer").click()
  await expect(page).toHaveURL("/")
  await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible()
  await expect(members(page)).toBeVisible()
  await expect(otherTab).toHaveURL("/login?next=%2Fme")

  await page.goto(`/users/${id}`)
  await expect(page.getByRole("heading")).toHaveText("Profil introuvable")
  await page.goto("/login")
  await logIn(page, email)
  await expect(page.getByRole("alert")).toHaveText(
    "E-mail ou mot de passe incorrect."
  )
})

test("without the profile, the page says it and offers to try again", async ({
  page,
}) => {
  const { name } = await openSettings(page)
  await page.route(`${API}/users/me`, (route) => route.abort())
  await page.reload()
  await expect(page.getByRole("alert")).toContainText(
    "Impossible de joindre le serveur. Vérifie ta connexion."
  )
  await expect(page.getByRole("radio", { name: "Français" })).toBeChecked()

  await page.unroute(`${API}/users/me`)
  await button(page, "Réessayer").click()
  await expect(username(page)).toHaveValue(name)
  await expect(page.getByRole("alert")).toHaveCount(0)
})

test.describe("on a phone, in English", () => {
  test.use({
    locale: "en-GB",
    viewport: { width: 320, height: 640 },
    hasTouch: true,
    isMobile: true,
  })

  test("everything can be changed, down to the account", async ({ page }) => {
    await page.goto("/register?next=/settings")
    const name = `Test ${crypto.randomUUID()}`.slice(0, 18)
    await page.getByLabel("Username").fill(name)
    await page.getByLabel("E-mail").fill(`${crypto.randomUUID()}@example.com`)
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD)
    await button(page, "Create my account").tap()
    await expect(page.getByLabel("Username")).toHaveValue(name)

    for (const language of ["English", "Français"]) {
      await page.getByRole("radio", { name: language }).tap()
      await expect(page.getByRole("radio", { name: language })).toBeChecked()
      const width = await page.evaluate(
        () => document.documentElement.scrollWidth
      )
      expect(width).toBe(320)
    }
    await page.getByRole("radio", { name: "English" }).tap()

    await page.getByLabel("Username").fill(`${name}2`)
    await button(page, "Save").tap()
    await expect(toast(page, "Changes saved")).toBeVisible()
    await page.getByLabel("Current password").fill(PASSWORD)
    await page.getByLabel("New password").fill(NEW_PASSWORD)
    await button(page, "Change password").tap()
    await expect(toast(page, "Password changed")).toBeVisible()

    await button(page, "Delete my account").tap()
    await expect(question(page)).toContainText("Delete your account?")
    await button(page, "Delete").tap()
    await expect(page).toHaveURL("/")
    await expect(page.getByRole("link", { name: "Log in" })).toBeVisible()
  })
})

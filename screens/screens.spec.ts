import { readFileSync, writeFileSync } from "node:fs"
import { basename } from "node:path"

import { expect, test, type Page } from "@playwright/test"

import demo from "../design/demo.json" with { type: "json" }
import { compare, type Area } from "./compare.ts"

type Screen = {
  /** The name of its picture, which also tells its theme. */
  name: string
  path: string
  /** Shows the site to Camille instead of a visitor. */
  isMember?: boolean
  /** The way to the state of the picture. */
  prepare?: (page: Page) => Promise<void>
  /** How many pixels still differ a little. The reason is written beside it. */
  faint?: number
}

// The mockups round the drawings of these icons: a few pixels of their curves differ a little.
const MOON = 7
const SUN = 10
const LANGUAGES = 18
const ALERT = 5
/** User, pencil, languages and log out. */
const MENU = 72
// On a phone, the logo falls on half a pixel: Chromium draws it in two ways.
const PHONE_LOGO = 7
// Chromium smooths one or two pixels of a round corner in several ways.
const CORNERS = 12

const THEO = "/users/7fde8b5c-5cda-4901-b643-1a251a5c20b9"

/** The bell of the members comes with lot 7: its place is left out. */
const BELL: Area = [106, 12, 150, 56]
const PHONE_BELL: Area = [82, 8, 126, 52]

const SCREENS: Screen[] = [
  {
    name: "login-light",
    path: "/login",
    prepare: fillLogIn,
    faint: LANGUAGES + MOON,
  },
  {
    name: "login-dark",
    path: "/login",
    prepare: fillLogIn,
    faint: LANGUAGES + SUN,
  },
  {
    name: "mobile-login-light",
    path: "/login",
    prepare: fillLogIn,
    faint: LANGUAGES + MOON,
  },
  {
    name: "login-error-light",
    path: "/login",
    prepare: failToLogIn,
    faint: LANGUAGES + MOON,
  },
  {
    name: "register-dark",
    path: "/register",
    prepare: fillSignUp,
    faint: LANGUAGES + SUN,
  },
  {
    name: "register-errors-light",
    path: "/register",
    prepare: failToSignUp,
    faint: LANGUAGES + MOON + ALERT,
  },
  { name: "home-light", path: "/", isMember: true, faint: MOON },
  { name: "home-dark", path: "/", isMember: true, faint: SUN },
  { name: "home-visitor-light", path: "/", faint: LANGUAGES + MOON },
  {
    name: "mobile-home-dark",
    path: "/",
    isMember: true,
    faint: SUN + PHONE_LOGO,
  },
  {
    name: "profile-menu-light",
    path: "/",
    isMember: true,
    prepare: openMenu,
    faint: MENU + MOON + CORNERS,
  },
  {
    name: "mobile-profile-menu-light",
    path: "/",
    isMember: true,
    prepare: openMenu,
    faint: MENU + MOON + CORNERS + PHONE_LOGO,
  },
  {
    name: "public-profile-light",
    path: THEO,
    isMember: true,
    faint: MOON + CORNERS,
  },
  {
    name: "public-profile-dark",
    path: THEO,
    isMember: true,
    faint: SUN + CORNERS,
  },
  {
    name: "mobile-public-profile-light",
    path: THEO,
    isMember: true,
    faint: MOON + CORNERS + PHONE_LOGO,
  },
  {
    name: "supplement-public-light",
    path: THEO,
    isMember: true,
    prepare: openWhey,
    faint: CORNERS,
  },
  {
    name: "supplement-public-dark",
    path: THEO,
    isMember: true,
    prepare: openWhey,
    faint: CORNERS,
  },
  {
    name: "mobile-supplement-public-dark",
    path: THEO,
    isMember: true,
    prepare: openWhey,
    faint: CORNERS,
  },
]

/** What the API answers. */
const ANSWERS: Record<string, { status?: number; json: unknown }> = {
  "/users": { json: demo.users },
  "/users/me": { json: demo.me },
  ...Object.fromEntries(
    Object.entries(demo.profiles).map(([id, json]) => [
      `/users/${id}`,
      { json },
    ])
  ),
  ...Object.fromEntries(
    Object.entries(demo.supplements).map(([id, json]) => [
      `/users/${id}/supplements`,
      { json },
    ])
  ),
  "/auth/login": { status: 401, json: { code: "wrong_credentials" } },
  "/auth/register": { status: 409, json: { code: "username_taken" } },
}

for (const screen of SCREENS) {
  test(screen.name, async ({ page }) => {
    const mockup = readFileSync(`design/screens/${screen.name}.png`)
    // A PNG file starts with its size.
    const width = mockup.readUInt32BE(16)
    const height = mockup.readUInt32BE(20)

    await page.setViewportSize({ width, height })
    await page.emulateMedia({
      colorScheme: screen.name.endsWith("dark") ? "dark" : "light",
    })
    await page.clock.setFixedTime(demo.today)
    await page.route("http://localhost:8100/api/v1/**", (route) => {
      const path = new URL(route.request().url()).pathname
      return route.fulfill(ANSWERS[path.replace("/api/v1", "")])
    })
    await page.route("**/demo/*", (route) =>
      route.fulfill({
        path: `design/images/${basename(route.request().url())}`,
      })
    )
    if (screen.isMember) {
      await page.addInitScript(() =>
        localStorage.setItem("wdawt-session", '{"access_token":"demo"}')
      )
    }
    await page.goto(screen.path)
    await screen.prepare?.(page)

    const bell = screen.name.startsWith("mobile") ? PHONE_BELL : BELL
    const leftOut = screen.isMember ? [bell] : []

    // Tries again while the page loads.
    await expect(async () => {
      await joinStrokes(page)
      const site = await page.screenshot({
        path: `.screens/${screen.name}.png`,
        animations: "disabled",
      })
      const result = await compare(page, mockup, site, leftOut)
      writeFileSync(`.screens/${screen.name}-differences.png`, result.picture)
      expect(result.visible, "pixels that differ").toBe(0)
      expect(result.faint, "pixels that differ a little").toBeLessThanOrEqual(
        screen.faint ?? 0
      )
    }).toPass({ timeout: 5_000 })
  })
}

/**
 * The mockups draw these icons in one stroke, and Lucide in several. Their crossings are lighter:
 * this is not a difference of drawing.
 */
async function joinStrokes(page: Page) {
  await page.evaluate(() => {
    const icons = document.querySelectorAll(".lucide-x, .lucide-external-link")
    for (const icon of icons) {
      const strokes = [...icon.querySelectorAll("path")]
      // Each one starts from the corner of the icon again.
      const all = strokes.map((stroke) => `M0 0${stroke.getAttribute("d")}`)
      strokes.forEach((stroke) => stroke.setAttribute("d", ""))
      strokes[0].setAttribute("d", all.join(""))
    }
  })
}

async function fillLogIn(page: Page) {
  await page.getByLabel("E-mail").fill("camille@example.com")
  await page.getByLabel("Mot de passe", { exact: true }).fill("motdepasse")
  await hideFocus(page)
}

async function failToLogIn(page: Page) {
  await fillLogIn(page)
  await page.getByRole("button", { name: "Se connecter" }).click()
  await page.getByRole("alert").waitFor()
}

async function fillSignUp(page: Page) {
  await page.getByLabel("Nom d'utilisateur").fill("Camille")
  await fillLogIn(page)
}

async function failToSignUp(page: Page) {
  await fillSignUp(page)
  await page.getByRole("button", { name: "Créer mon compte" }).click()
  await page.getByText("Ce nom est déjà pris.").waitFor()
  await page.getByLabel("Mot de passe", { exact: true }).fill("magnes")
  await hideFocus(page)
}

async function openMenu(page: Page) {
  await page.getByRole("button", { name: "Ouvrir le menu du profil" }).click()
  await page.getByText("camille@example.com").waitFor()
  // The mockups never show what is under the mouse.
  await page.mouse.move(0, 0)
}

async function openWhey(page: Page) {
  await page.getByRole("link", { name: "Whey native chocolat" }).click()
  await page.getByRole("dialog").waitFor()
  await page.mouse.move(0, 0)
}

/** The mockups never show which field has the focus. */
async function hideFocus(page: Page) {
  await page.locator(":focus").blur()
}

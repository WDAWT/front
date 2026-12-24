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
  /** What to compare, as long as the rest of the page is not built. */
  areas?: Area[]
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
  // The cards of the home page come with lot 4, and the bell with lot 7: their place is left out.
  {
    name: "home-visitor-light",
    path: "/",
    areas: [[0, 0, 1440, 180]],
    faint: LANGUAGES + MOON,
  },
  {
    name: "mobile-home-dark",
    path: "/",
    isMember: true,
    areas: [
      [0, 0, 82, 62],
      [126, 0, 390, 62],
      [0, 62, 390, 160],
    ],
    faint: SUN + PHONE_LOGO,
  },
  // The cards also show through the round corners of the menu.
  {
    name: "profile-menu-light",
    path: "/",
    isMember: true,
    prepare: openMenu,
    areas: [
      [0, 0, 106, 66],
      [150, 0, 1440, 66],
      [28, 78, 316, 391],
      [40, 66, 304, 403],
    ],
    faint: MENU + MOON,
  },
  {
    name: "mobile-profile-menu-light",
    path: "/",
    isMember: true,
    prepare: openMenu,
    areas: [
      [0, 0, 82, 58],
      [126, 0, 390, 58],
      [10, 70, 310, 383],
      [22, 58, 298, 395],
    ],
    faint: MENU + MOON + PHONE_LOGO,
  },
]

/** What the API answers. */
const ANSWERS: Record<string, { status?: number; json: unknown }> = {
  "/users": { json: demo.users },
  "/users/me": { json: demo.me },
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

    // Tries again while the page loads.
    await expect(async () => {
      const site = await page.screenshot({
        path: `.screens/${screen.name}.png`,
        animations: "disabled",
      })
      const areas = screen.areas ?? [[0, 0, width, height]]
      const result = await compare(page, mockup, site, areas)
      writeFileSync(`.screens/${screen.name}-differences.png`, result.picture)
      expect(result.visible, "pixels that differ").toBe(0)
      expect(result.faint, "pixels that differ a little").toBeLessThanOrEqual(
        screen.faint ?? 0
      )
    }).toPass({ timeout: 5_000 })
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

/** The mockups never show which field has the focus. */
async function hideFocus(page: Page) {
  await page.locator(":focus").blur()
}

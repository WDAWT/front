import { expect, test, type Page } from "@playwright/test"

import { API, callApi, logOut, menu, signUp } from "./helpers.ts"

test.use({ locale: "fr-FR" })

type Supplement = { id: string; owner_id: string; name: string }

/** A new member with some supplements, seen by a visitor. */
async function visitProfile(page: Page, ...supplements: object[]) {
  await page.goto("/register")
  const { name } = await signUp(page)
  const { id } = await callApi<{ id: string }>(page, "GET", "/users/me")
  const added: Supplement[] = []
  for (const supplement of supplements) {
    added.push(
      await callApi(page, "POST", "/supplements", {
        dose_amount: 2,
        dose_unit: "capsule",
        intakes_per_day: 1,
        days_per_week: 7,
        ...supplement,
      })
    )
  }
  await logOut(page)
  await page.goto("/")
  await expect(page.getByRole("heading")).toContainText("Membres")
  await page.goto(`/users/${id}`)
  await expect(page.getByRole("heading")).toHaveText(name)
  return { id, name, supplements: added }
}

const sheet = (page: Page) => page.getByRole("dialog")

test("a visitor goes from the members to a profile", async ({ page }) => {
  await page.goto("/register")
  await signUp(page)
  await logOut(page)
  await page.goto("/")

  const member = page.getByRole("main").getByRole("link").first()
  const name = await member.locator("span").last().innerText()
  await member.click()

  await expect(page).toHaveURL(/\/users\/[0-9a-f-]{36}$/)
  await expect(page.getByRole("heading")).toHaveText(name)
})

test("a sheet says everything, in the language of the page", async ({
  page,
}) => {
  await visitProfile(page, {
    name: "Whey native",
    strength: "24 g de protéines par dose",
    timing: "Au réveil",
    description: "Première ligne\nDeuxième ligne",
    purchase_url: "https://www.example.com/whey?from=wdawt",
    affiliate_code: "THEO10",
    dose_amount: 1.5,
    dose_unit: "scoop",
    intakes_per_day: 2,
    days_per_week: 5,
  })
  const card = page.getByRole("link", { name: "Whey native" })
  await expect(card).toContainText("1,5 dose2 fois par jour, 5 j/7")
  await card.click()
  await expect(sheet(page)).toMatchAriaSnapshot(`
    - dialog "Whey native":
      - button "Fermer"
      - paragraph: 1,5 dose 2 fois par jour, 5 jours par semaine
      - heading "Whey native" [level=2]
      - paragraph: 24 g de protéines par dose
      - term: Moment
      - definition: Au réveil
      - term: Description
      - definition: Première ligne Deuxième ligne
      - link "Acheter sur example.com"
      - button "Copier le code THEO10"
  `)

  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Changer de langue" }).click()
  await expect(card).toContainText("1.5 scoopstwice a day, 5 days a week")
  await card.click()
  await expect(sheet(page)).toMatchAriaSnapshot(`
    - dialog "Whey native":
      - button "Close"
      - paragraph: 1.5 scoops twice a day, 5 days a week
      - term: When
      - link "Buy at example.com"
      - button "Copy the code THEO10"
  `)
})

test("the link of a sheet can be shared", async ({ page, context }) => {
  const { id, name, supplements } = await visitProfile(
    page,
    { name: "Magnésium" },
    { name: "Zinc" }
  )
  await page.getByRole("link", { name: "Zinc" }).click()
  await expect(sheet(page)).toBeVisible()
  const address = page.url()
  expect(address).toContain(`?supplement=${supplements[1].id}`)

  const friend = await context.newPage()
  await friend.goto(address)
  await expect(sheet(friend).getByRole("heading")).toHaveText("Zinc")
  await sheet(friend).getByRole("button", { name: "Fermer" }).click()

  await expect(sheet(friend)).toBeHidden()
  await expect(friend).toHaveURL(`/users/${id}`)
  await expect(friend.getByRole("heading")).toHaveText(name)
})

test("Back closes a sheet, and a closed sheet is not in the way of Back", async ({
  page,
}) => {
  const { id, name } = await visitProfile(page, { name: "Zinc" })
  const card = page.getByRole("link", { name: "Zinc" })

  await card.click()
  await expect(sheet(page)).toBeVisible()
  await page.goBack()
  await expect(sheet(page)).toBeHidden()
  await expect(page.getByRole("heading")).toHaveText(name)

  await page.goForward()
  await expect(sheet(page)).toBeVisible()
  // The second click comes before the browser has gone back.
  await sheet(page)
    .getByRole("button", { name: "Fermer" })
    .evaluate((button: HTMLElement) => {
      button.click()
      button.click()
    })
  await expect(sheet(page)).toBeHidden()
  await expect(page).toHaveURL(`/users/${id}`)
  await expect(card).toBeFocused()

  await page.goBack()
  await expect(page.getByRole("heading")).toContainText("Membres")
})

test("the page does not move when a sheet opens and closes", async ({
  page,
}) => {
  const names = Array.from({ length: 12 }, (_, index) => `Zinc ${index + 10}`)
  await page.setViewportSize({ width: 390, height: 600 })
  await visitProfile(page, ...names.map((name) => ({ name })))
  // Not by its role: the page behind a sheet has none.
  const card = page.locator("main").getByText("Zinc 18")
  await card.scrollIntoViewIfNeeded()
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(600)
  const before = await card.boundingBox()

  await card.click()
  await expect(sheet(page)).toBeVisible()
  expect(await card.boundingBox()).toEqual(before)

  await sheet(page).getByRole("button", { name: "Fermer" }).click()
  await expect(sheet(page)).toBeHidden()
  expect(await card.boundingBox()).toEqual(before)
})

test("the shop opens in a new tab, and its code is copied", async ({
  page,
  context,
  baseURL,
}) => {
  const address = `${baseURL}/robots.txt`
  await visitProfile(page, {
    name: "Zinc",
    purchase_url: address,
    affiliate_code: "ZINC-5",
  })
  await page.getByRole("link", { name: "Zinc" }).click()

  const opened = context.waitForEvent("page")
  const shop = sheet(page).getByRole("link", {
    name: `Acheter sur ${new URL(address).hostname}`,
  })
  await shop.click()
  const tab = await opened
  await expect(tab).toHaveURL(address)
  expect(await tab.evaluate(() => window.opener)).toBeNull()
  await tab.close()

  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await sheet(page).getByRole("button", { name: "Copier le code" }).click()
  await expect(sheet(page).getByRole("status")).toHaveText("Code copié")
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "ZINC-5"
  )
  await expect(sheet(page).getByRole("status")).toBeEmpty()
})

test("a purchase link that is not a web page is not shown", async ({
  page,
}) => {
  await page.route(`${API}/users/*/supplements`, async (route) => {
    const response = await route.fetch()
    const supplements = await response.json()
    supplements[0].purchase_url = "javascript:alert(1)"
    await route.fulfill({ response, json: supplements })
  })
  await visitProfile(page, {
    name: "Zinc",
    purchase_url: "https://example.com",
  })
  await page.getByRole("link", { name: "Zinc" }).click()

  await expect(sheet(page).getByRole("heading")).toHaveText("Zinc")
  await expect(sheet(page).getByRole("link")).toHaveCount(0)
})

test("a profile can be empty, or not exist at all", async ({ page }) => {
  const { name } = await visitProfile(page)
  await expect(page.getByRole("main")).toContainText("Aucun complément")
  await expect(page.getByRole("main")).toContainText(
    `${name} n'a encore rien ajouté.`
  )

  for (const id of [crypto.randomUUID(), "not-an-id"]) {
    await page.goto(`/users/${id}`)
    await expect(page.getByRole("heading")).toHaveText("Profil introuvable")
  }
  await page.getByRole("link", { name: "Revenir à l'accueil" }).click()
  await expect(page).toHaveURL("/")
})

test("your own public address leads to your profile, with what is open", async ({
  page,
}) => {
  await page.goto("/register")
  await signUp(page)
  const { id } = await callApi<{ id: string }>(page, "GET", "/users/me")

  await page.goto(`/users/${id}?supplement=1`)

  await expect(page).toHaveURL("/me?supplement=1")
})

test("the members come 48 at a time", async ({ page }) => {
  const everyone = Array.from({ length: 100 }, (_, index) => ({
    id: crypto.randomUUID(),
    username: `Membre ${index + 1}`,
    avatar_url: null,
  }))
  let isBroken = false
  await page.route(`${API}/users?*`, (route) => {
    const query = new URL(route.request().url()).searchParams
    const [limit, offset] = [
      Number(query.get("limit")),
      Number(query.get("offset")),
    ]
    if (isBroken) return route.abort()
    // Someone signed up in the meantime: the last member of a page comes again in the next one.
    const start = Math.max(0, offset - 1)
    return route.fulfill({
      json: { items: everyone.slice(start, start + limit), total: 100 },
    })
  })
  await page.goto("/")
  const members = page.getByRole("main").getByRole("listitem")
  const more = page.getByRole("button", { name: "Voir plus" })
  await expect(page.getByRole("heading")).toHaveText("Membres100")
  await expect(members).toHaveCount(48)

  await more.click()
  await expect(members).toHaveCount(95)

  isBroken = true
  await more.click()
  await expect(page.getByRole("alert")).toContainText(
    "Impossible de joindre le serveur."
  )
  await expect(members).toHaveCount(95)
  isBroken = false
  await page.getByRole("button", { name: "Réessayer" }).click()

  await expect(members).toHaveCount(100)
  await expect(more).toBeHidden()
  await expect(page.getByRole("alert")).toBeHidden()
})

test("a member sees which card is theirs", async ({ page }) => {
  await page.goto("/register")
  const { name } = await signUp(page)
  const me = await callApi<object>(page, "GET", "/users/me")
  await page.route(`${API}/users?*`, (route) =>
    route.fulfill({ json: { items: [me], total: 1 } })
  )
  await page.goto("/")

  await page.getByRole("link", { name: `${name} Toi` }).click()

  await expect(page).toHaveURL("/me")
  await expect(menu(page)).toBeVisible()
})

test.describe("on a phone", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })

  test("a finger closes the sheet by pulling it down", async ({ page }) => {
    const { id } = await visitProfile(page, { name: "Zinc" })
    await page.getByRole("link", { name: "Zinc" }).tap()
    await expect(sheet(page)).toBeVisible()
    await page.evaluate(() =>
      Promise.all(document.getAnimations().map((move) => move.finished))
    )
    const { x, y, width } = (await sheet(page).boundingBox())!

    const finger = await page.context().newCDPSession(page)
    const touch = (type: "touchStart" | "touchMove", top: number) =>
      finger.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: [{ x: x + width / 2, y: y + top }],
      })
    await touch("touchStart", 40)
    for (let top = 60; top <= 300; top += 20) await touch("touchMove", top)
    await finger.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    })

    await expect(sheet(page)).toBeHidden()
    await expect(page).toHaveURL(`/users/${id}`)
  })

  test("the text of the fields is large enough for an iPhone", async ({
    page,
  }) => {
    await page.goto("/login")
    // Below 16px, Safari zooms into the page.
    await expect(page.getByLabel("E-mail")).toHaveCSS("font-size", "16px")
  })
})

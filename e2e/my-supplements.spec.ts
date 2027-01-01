import { expect, test, type Page } from "@playwright/test"

import { API, buy, callApi, menu } from "./helpers.ts"
import {
  addMeal,
  button,
  card,
  form,
  openMyProfile,
  question,
  sheet,
  tab,
  toast,
  type Supplement,
} from "./my-page.ts"
import { look, takePhoto } from "./photos.ts"

test.use({ locale: "fr-FR" })

const listMine = (page: Page) =>
  callApi<Supplement[]>(page, "GET", "/users/me/supplements")

/** The address of an image of the site, which also holds a part of its content. */
const imageOf = (id: string) =>
  expect.stringMatching(new RegExp(`/default-images/${id}-[0-9a-f]+\\.webp$`))

/** What the form shows. */
const image = (page: Page) => form(page).locator("img")

const images = (page: Page) =>
  page.getByRole("dialog", { name: "Choisir une image" })

/** The changes that the page sends from now on. Playwright cannot read them by itself. */
async function listenToChanges(page: Page): Promise<unknown[]> {
  const changes: unknown[] = []
  await page.exposeFunction("tell", (body: string) => {
    changes.push(JSON.parse(body))
  })
  await page.addInitScript(() => {
    const send = window.fetch
    window.fetch = async (input, init) => {
      const request = new Request(input, init)
      if (request.method === "PATCH") {
        const { tell } = window as unknown as { tell: (body: string) => void }
        tell(await request.clone().text())
      }
      return send(request)
    }
  })
  return changes
}

test("a supplement is added with everything it can hold", async ({ page }) => {
  await openMyProfile(page)
  await card(page, "Ajouter un complément").click()
  await expect(page).toHaveURL("/me?add")

  await page.getByLabel("Nom").fill("  Whey native ")
  await page.getByLabel("Dosage").fill("24 g de protéines par dose")
  await page.getByLabel("Quantité").fill("1,5")
  await page.getByLabel("Unité").selectOption({ label: "dose" })
  await button(page, "Une fois de plus").click()
  for (const day of ["mercredi", "samedi", "dimanche"]) {
    await button(page, day).click()
  }
  await expect(form(page)).toContainText(
    "1,5 dose2 fois par jour, les lundi, mardi, jeudi et vendredi"
  )
  await page.getByLabel("Moment de la prise").fill("Au réveil")
  await page.getByLabel("Lien d'achat").fill("https://www.example.com/whey")
  await page.getByLabel("Code d'affiliation").fill("CAMILLE10")
  await page.getByLabel("Description").fill("Première ligne\nDeuxième ligne")
  await button(page, "Ajouter le complément").click()

  await expect(toast(page, "Complément ajouté")).toBeVisible()
  await expect(form(page)).toBeHidden()
  await expect(page).toHaveURL("/me")
  await expect(tab(page, "Compléments")).toHaveText(/1$/)
  await expect(card(page, "Whey native")).toContainText(
    "1,5 dose2 fois par jour, lun., mar., jeu., ven.Aucun achat noté"
  )
  expect(await listMine(page)).toMatchObject([
    {
      name: "Whey native",
      strength: "24 g de protéines par dose",
      dose_amount: 1.5,
      dose_unit: "scoop",
      intakes_per_day: 2,
      weekdays: ["monday", "tuesday", "thursday", "friday"],
      timing: "Au réveil",
      purchase_url: "https://www.example.com/whey",
      affiliate_code: "CAMILLE10",
      description: "Première ligne\nDeuxième ligne",
      image_url: imageOf("whey"),
      image_source: "automatic",
      default_image: null,
    },
  ])
})

test("the days are chosen one by one, and one always stays", async ({
  page,
}) => {
  const changes = await listenToChanges(page)
  const [{ id }] = await openMyProfile(page, { name: "Zinc" })
  await page.goto(`/me?edit=${id}`)
  const days = form(page).getByRole("group", { name: "Jours de prise" })
  const chosen = days.getByRole("button", { pressed: true })
  await expect(chosen).toHaveText(
    ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"] // Every day, at first.
  )

  // From the keyboard too.
  await button(page, "lundi").press("Space")
  for (const day of ["mardi", "mercredi", "jeudi", "vendredi", "samedi"]) {
    await button(page, day).click()
  }
  await expect(form(page)).toContainText("1 fois par jour, le dimanche")
  await button(page, "dimanche").click()
  await expect(chosen).toHaveText(["Dim"])

  // Chosen in any order, they are sent in the order of the week.
  await button(page, "mercredi").click()
  await expect(form(page)).toContainText("les mercredi et dimanche")
  await button(page, "Enregistrer").click()

  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  expect(changes).toEqual([{ weekdays: ["wednesday", "sunday"] }])
  await expect(card(page, "Zinc")).toContainText("Mer., dim.")
})

test("only what changed is sent, and an empty field is cleared", async ({
  page,
}) => {
  const changes = await listenToChanges(page)
  const [{ id }] = await openMyProfile(page, {
    name: "Zinc",
    timing: "Le matin",
    strength: "x",
  })
  await buy(page, id, 60)
  await page.reload()
  await card(page, "Zinc").click()
  await expect(sheet(page)).toContainText("Le matin")
  await page.getByRole("link", { name: "Modifier", exact: true }).click()
  // The sheet that goes away has a quantity too.
  const dose = form(page).getByLabel("Quantité")
  await expect(dose).toHaveValue("2")

  await page.getByLabel("Moment de la prise").fill("")
  await dose.fill("2,5")
  await page.getByLabel("Nom").fill("Zinc ")
  await button(page, "Enregistrer").click()

  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  expect(changes).toEqual([{ timing: null, dose_amount: 2.5 }])
  // Back on the sheet, which already shows them.
  await expect(sheet(page)).toContainText("2,5 gélules")
  await expect(sheet(page)).not.toContainText("Le matin")

  await page.goBack()
  await expect(sheet(page)).toBeHidden()
  await expect(page).toHaveURL("/me")
})

test("a form without any change sends nothing", async ({ page }) => {
  const changes = await listenToChanges(page)
  const [{ id }] = await openMyProfile(page, { name: "Zinc" })
  await page.goto(`/me?edit=${id}`)

  await button(page, "Enregistrer").click()

  await expect(form(page)).toBeHidden()
  await expect(page).toHaveURL("/me")
  expect(changes).toEqual([])
})

test("the wrong fields say why, and nothing is sent", async ({ page }) => {
  await openMyProfile(page)
  await card(page, "Ajouter un complément").click()
  let isSent = false
  // The form still asks for its image.
  page.on("request", (request) => {
    if (request.method() !== "GET") isSent = true
  })
  const submit = button(page, "Ajouter le complément")

  await page.getByLabel("Quantité").fill("0")
  await page.getByLabel("Lien d'achat").fill("example.com")
  await submit.click()

  await expect(page.getByLabel("Nom")).toHaveAccessibleDescription(
    "Il faut un nom."
  )
  await expect(page.getByLabel("Nom")).toBeFocused()
  await expect(page.getByLabel("Quantité")).toHaveAccessibleDescription(
    "Vérifie la dose : plus de 0, avec 3 décimales au plus."
  )
  await expect(page.getByLabel("Lien d'achat")).toHaveAccessibleDescription(
    "Il faut une adresse qui commence par http:// ou https://."
  )
  expect(isSent).toBe(false)
})

test("a refusal of the API goes under its field", async ({ page }) => {
  await openMyProfile(page)
  await page.route(`${API}/supplements`, (route) =>
    route.fulfill({ status: 422, json: { code: "invalid_purchase_url" } })
  )
  await card(page, "Ajouter un complément").click()
  await page.getByLabel("Nom").fill("Zinc")
  await button(page, "Ajouter le complément").click()

  await expect(page.getByLabel("Lien d'achat")).toHaveAccessibleDescription(
    "Il faut une adresse qui commence par http:// ou https://."
  )
  await expect(page.getByLabel("Nom")).toHaveValue("Zinc")
})

test("Enter pressed twice adds one supplement", async ({ page }) => {
  await openMyProfile(page)
  await page.route(`${API}/supplements`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    await route.continue()
  })
  await card(page, "Ajouter un complément").click()
  await page.getByLabel("Nom").fill("Zinc")
  await page.keyboard.press("Enter")
  await page.keyboard.press("Enter")

  await expect(toast(page, "Complément ajouté")).toBeVisible()
  expect(await listMine(page)).toHaveLength(1)
})

test("leaving what was typed asks first", async ({ page }) => {
  await openMyProfile(page)
  await card(page, "Ajouter un complément").click()
  await page.getByLabel("Nom").fill("Zinc")

  const ways = [
    () => page.goBack(),
    () => page.keyboard.press("Escape"),
    () => button(page, "Fermer").click(),
    () => button(page, "Annuler").click(),
  ]
  for (const leave of ways) {
    await leave()
    await expect(question(page)).toContainText("Quitter sans enregistrer ?")
    await button(page, "Rester").click()
    await expect(question(page)).toBeHidden()
    await expect(page).toHaveURL("/me?add")
    await expect(page.getByLabel("Nom")).toHaveValue("Zinc")
  }

  // Beside the form: often a mistake, so nothing happens.
  await page.mouse.click(5, 300)
  await expect(question(page)).toBeHidden()
  await expect(form(page)).toBeVisible()

  await page.goBack()
  await button(page, "Quitter").click()
  await expect(form(page)).toBeHidden()
  await expect(page).toHaveURL("/me")

  // What was typed is really lost, and nothing asks any more.
  await card(page, "Ajouter un complément").click()
  await expect(page.getByLabel("Nom")).toHaveValue("")
  await page.keyboard.press("Escape")
  await expect(form(page)).toBeHidden()
  await expect(page).toHaveURL("/me")
})

test("a form in which nothing was typed closes at once", async ({ page }) => {
  await openMyProfile(page)
  for (const close of [
    () => page.mouse.click(5, 300),
    () => button(page, "Annuler").click(),
    () => page.goBack(),
  ]) {
    await card(page, "Ajouter un complément").click()
    await expect(form(page)).toBeVisible()
    await close()
    await expect(form(page)).toBeHidden()
    await expect(page).toHaveURL("/me")
  }
})

test("closing the tab asks too, once something was typed", async ({ page }) => {
  await openMyProfile(page)
  await card(page, "Ajouter un complément").click()
  await page.getByLabel("Nom").fill("Zinc")

  const asked = page.waitForEvent("dialog")
  await page.close({ runBeforeUnload: true })
  expect((await asked).type()).toBe("beforeunload")
})

test("a 12 MB photo of a phone is accepted, the right way up", async ({
  page,
}) => {
  await openMyProfile(page)
  const photo = await takePhoto(page)
  await card(page, "Ajouter un complément").click()
  await page.getByLabel("Nom").fill("Zinc")
  await page.locator("input[type=file]").setInputFiles(photo)
  await expect(button(page, "Changer la photo")).toBeVisible()
  await button(page, "Ajouter le complément").click()
  await expect(toast(page, "Complément ajouté")).toBeVisible()

  const [{ image_url }] = await listMine(page)
  const stored = await (await page.request.get(image_url!)).body()
  expect(await look(page, stored)).toEqual({
    width: 900,
    height: 1200,
    left: "blue",
    right: "red",
  })
  await expect(card(page, "Zinc").locator("img")).toHaveJSProperty(
    "naturalHeight",
    1200
  )
})

test("a photo can be replaced and removed", async ({ page }) => {
  const [{ id }] = await openMyProfile(page, { name: "Zinc" })
  await page.goto(`/me?edit=${id}`)
  const choose = page.locator("input[type=file]")
  await choose.setInputFiles("design/images/produit-zinc.webp")
  await button(page, "Enregistrer").click()
  await expect(card(page, "Zinc").locator("img")).toBeVisible()
  const [{ image_url: first }] = await listMine(page)

  await page.goto(`/me?edit=${id}`)
  await choose.setInputFiles("design/images/produit-whey.webp")
  await button(page, "Enregistrer").click()
  await expect(form(page)).toBeHidden()
  await expect(card(page, "Zinc").locator("img")).not.toHaveAttribute(
    "src",
    first!
  )

  await page.goto(`/me?edit=${id}`)
  await button(page, "Retirer la photo").click()
  await expect(
    form(page).getByRole("button", { name: "Ajouter une photo" })
  ).toBeVisible()
  await expect(image(page)).toHaveAttribute("src", imageOf("zinc"))
  await button(page, "Enregistrer").click()
  await expect(form(page)).toBeHidden()
  await expect(card(page, "Zinc").locator("img")).toHaveAttribute(
    "src",
    imageOf("zinc")
  )
  expect(await listMine(page)).toMatchObject([{ image_source: "automatic" }])
})

test("without any choice, the image follows the name", async ({ page }) => {
  await openMyProfile(page)
  await card(page, "Ajouter un complément").click()
  // Nothing to go by yet: a plain one, for the unit.
  await expect(image(page)).toHaveAttribute("src", imageOf("capsules"))
  await page.getByLabel("Unité").selectOption("sachet")
  await expect(image(page)).toHaveAttribute("src", imageOf("sachets"))

  await page.getByLabel("Nom").fill("super whey")
  await expect(image(page)).toHaveAttribute("src", imageOf("whey"))
  await page.getByLabel("Nom").fill("Super Whey Masse")
  await expect(image(page)).toHaveAttribute("src", imageOf("mass-gainer"))
  await expect(form(page).getByText("Auto", { exact: true })).toBeVisible()
  await expect(button(page, "Retirer l'image")).toHaveCount(0)
  await button(page, "Ajouter le complément").click()

  const photo = card(page, "Super Whey Masse").locator("img")
  await expect(photo).toHaveAttribute("src", imageOf("mass-gainer"))
  await expect(photo).toHaveJSProperty("naturalWidth", 800)

  // Nothing was stored: another name gives another image.
  const [{ id }] = await listMine(page)
  await page.goto(`/me?edit=${id}`)
  await page.getByLabel("Nom").fill("Magnesium bisglicinate")
  await expect(image(page)).toHaveAttribute("src", imageOf("magnesium"))
  await button(page, "Enregistrer").click()
  await expect(
    card(page, "Magnesium bisglicinate").locator("img")
  ).toHaveAttribute("src", imageOf("magnesium"))
})

test("an image of the site is chosen, then given up", async ({ page }) => {
  await openMyProfile(page)
  await card(page, "Ajouter un complément").click()
  await page.getByLabel("Nom").fill("Ma boîte bleue")
  await page.getByLabel("Description").fill("Le soir")
  await button(page, "Choisir parmi les images").click()
  const all = images(page).getByRole("group").getByRole("button")
  await expect(all.first()).toHaveText("Whey")
  expect(await all.count()).toBeGreaterThan(40)
  await expect(all.and(page.locator("[aria-pressed=true]"))).toHaveCount(0)

  const search = page.getByLabel("Rechercher une image")
  await search.fill("rien de tel")
  await expect(images(page)).toContainText("Aucune image pour « rien de tel ».")
  // Escape empties the search first, then goes back to the form.
  await search.press("Escape")
  await expect(search).toHaveValue("")
  await page.keyboard.press("Escape")
  await expect(page.getByLabel("Nom")).toHaveValue("Ma boîte bleue")
  await expect(button(page, "Choisir parmi les images")).toBeFocused()

  await page.keyboard.press("Enter")
  await search.fill("MAGNE")
  await expect(all).toHaveText(["Magnésium"])
  await all.press("Enter")
  await expect(image(page)).toHaveAttribute("src", imageOf("magnesium"))
  await expect(button(page, "Choisir parmi les images")).toBeFocused()
  await expect(page.getByLabel("Description")).toHaveValue("Le soir")
  await button(page, "Ajouter le complément").click()
  await expect(card(page, "Ma boîte bleue").locator("img")).toHaveAttribute(
    "src",
    imageOf("magnesium")
  )
  const [{ id, ...saved }] = await listMine(page)
  expect(saved).toMatchObject({
    image_source: "chosen",
    default_image: "magnesium",
  })

  await page.goto(`/me?edit=${id}`)
  await button(page, "Choisir parmi les images").click()
  await expect(images(page).getByRole("button", { pressed: true })).toHaveText(
    "Magnésium"
  )
  await button(page, "Retour au complément").click()
  await button(page, "Retirer l'image").click()
  await expect(image(page)).toHaveAttribute("src", imageOf("capsules"))
  await button(page, "Enregistrer").click()
  await expect(form(page)).toBeHidden()
  expect(await listMine(page)).toMatchObject([
    { image_source: "automatic", default_image: null },
  ])
})

test("a choice takes the place of a photo, and a photo of a choice", async ({
  page,
}) => {
  const changes = await listenToChanges(page)
  const [{ id }] = await openMyProfile(page, { name: "Zinc" })
  await page.goto(`/me?edit=${id}`)
  const choose = page.locator("input[type=file]")
  await choose.setInputFiles("design/images/produit-zinc.webp")
  await expect(button(page, "Retirer la photo")).toBeVisible()
  // The last one wins, before saving too.
  await button(page, "Choisir parmi les images").click()
  await images(page).getByRole("button", { name: "Fer" }).click()
  await expect(button(page, "Retirer la photo")).toHaveCount(0)
  await choose.setInputFiles("design/images/produit-zinc.webp")
  await button(page, "Enregistrer").click()
  await expect(form(page)).toBeHidden()
  expect(changes).toEqual([])
  const [{ image_url: photo, ...sent }] = await listMine(page)
  expect(sent).toMatchObject({ image_source: "photo", default_image: null })

  await page.goto(`/me?edit=${id}`)
  await expect(image(page)).toHaveAttribute("src", photo)
  await button(page, "Choisir parmi les images").click()
  await images(page).getByRole("button", { name: "Fer" }).click()
  // It would be lost.
  await page.keyboard.press("Escape")
  await expect(question(page)).toContainText("Quitter sans enregistrer ?")
  await button(page, "Rester").click()
  await button(page, "Enregistrer").click()
  await expect(form(page)).toBeHidden()
  expect(changes).toEqual([{ default_image: "iron" }])
  expect(await listMine(page)).toMatchObject([{ image_url: imageOf("iron") }])
  // Its file is not kept.
  expect((await page.request.get(photo)).ok()).toBe(false)
})

test("images that cannot load can be asked again", async ({ page }) => {
  await openMyProfile(page)
  await page.route(`${API}/default-images`, (route) => route.abort())
  await card(page, "Ajouter un complément").click()
  await button(page, "Choisir parmi les images").click()
  await expect(images(page).getByRole("alert")).toContainText(
    "Impossible de joindre le serveur."
  )
  await page.unroute(`${API}/default-images`)
  await button(page, "Réessayer").click()
  await expect(
    images(page).getByRole("button", { name: "Créatine" })
  ).toBeVisible()
})

test("without its photo, the supplement is still added", async ({ page }) => {
  await openMyProfile(page)
  await page.route(`${API}/supplements/*/image`, (route) => route.abort())
  await card(page, "Ajouter un complément").click()
  await page.getByLabel("Nom").fill("Zinc")
  await page
    .locator("input[type=file]")
    .setInputFiles("design/images/produit-zinc.webp")
  await button(page, "Ajouter le complément").click()

  await expect(
    toast(page, "La photo n'a pas pu être envoyée. Le reste est enregistré.")
  ).toBeVisible()
  await expect(form(page)).toBeHidden()
  await expect(card(page, "Zinc")).toBeVisible()
  expect(await listMine(page)).toHaveLength(1)
})

test("a file that is not a photo is refused at once", async ({ page }) => {
  await openMyProfile(page)
  await card(page, "Ajouter un complément").click()
  await page.locator("input[type=file]").setInputFiles({
    name: "notes.png",
    mimeType: "image/png",
    buffer: Buffer.from("not a photo"),
  })

  await expect(form(page).getByRole("alert")).toHaveText(
    "Cette image ne peut pas être lue. Essaie un fichier JPEG, PNG ou WebP."
  )
  await expect(
    form(page).getByRole("button", { name: "Ajouter une photo" })
  ).toBeVisible()
})

test("the stock is on the card, and purchases lock the unit", async ({
  page,
}) => {
  const changes = await listenToChanges(page)
  const [zinc, iron] = await openMyProfile(
    page,
    { name: "Zinc" },
    { name: "Fer" }
  )
  await buy(page, zinc.id, 10)
  await buy(page, iron.id, 200)
  await page.reload()

  await expect(card(page, "Zinc")).toContainText(/Reste \d+\sgélules/)
  await expect(card(page, "Zinc")).toContainText(/Fin dans [456]\sjours/)
  await expect(card(page, "Fer")).toContainText(/Fin le \d/)

  await page.goto(`/me?edit=${zinc.id}`)
  await expect(page.getByLabel("Unité")).toBeDisabled()
  await expect(form(page)).toContainText(
    "La nouvelle dose compte à partir d'aujourd'hui. L'unité est bloquée, car tes achats sont comptés dedans."
  )
  // A field that is disabled does not count as a change.
  await page.getByLabel("Quantité").fill("1")
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  expect(changes).toEqual([{ dose_amount: 1 }])
})

test("the nutrition of a supplement counts in the meals, which lock its unit", async ({
  page,
}) => {
  const changes = await listenToChanges(page)
  const [whey] = await openMyProfile(page, {
    name: "Whey native",
    dose_amount: 1,
    dose_unit: "scoop",
  })
  await addMeal(page, {
    name: "Shaker",
    supplements: [{ supplement_id: whey.id, quantity: 2 }],
  })
  await page.goto(`/me?edit=${whey.id}`)
  await expect(page.getByLabel("Unité")).toBeDisabled()
  await expect(form(page)).toContainText(
    "L'unité est bloquée, car tes repas sont comptés dedans."
  )

  await button(page, "Ajouter les valeurs nutritionnelles").click()
  await expect(form(page)).toContainText(/Valeurs nutritionnelles pour 1.dose/)
  await expect(page.getByLabel("Calories")).toBeFocused()
  await page.getByLabel("Calories").fill("113")
  await page.getByLabel("Protéines").fill("24,5")
  await button(page, "Enregistrer").click()
  await expect(form(page)).toContainText(
    "Remplis les calories, les glucides, les protéines et les lipides, ou vide tout."
  )
  await page.getByLabel("Glucides").fill("1.5")
  await page.getByLabel("Lipides").fill("1,2")
  await button(page, "Enregistrer").click()
  await expect(toast(page, "Modifications enregistrées")).toBeVisible()
  // Nobody knows the fibre.
  expect(changes).toEqual([
    {
      nutrition: {
        energy_kcal: 113,
        carbs: 1.5,
        protein: 24.5,
        fiber: null,
        fat: 1.2,
      },
    },
  ])

  await card(page, "Whey native").click()
  await page.getByRole("tab", { name: "Fiche" }).click()
  await expect(sheet(page, "Whey native")).toContainText(
    /113.kcal, 25.g de protéines, 1,5.g de glucides, 1,2.g de lipides par dose/
  )
  await expect(sheet(page, "Whey native")).toContainText("Shaker")
  await page.keyboard.press("Escape")

  // The meal already counts it.
  await tab(page, "Repas").click()
  await expect(card(page, "Shaker")).toContainText(/226.kcal/)

  // Then it is corrected, and at last removed.
  await page.goto(`/me?edit=${whey.id}`)
  await page.getByLabel("Calories").fill("100")
  await button(page, "Enregistrer").click()
  await expect(form(page)).toBeHidden()
  await tab(page, "Repas").click()
  await expect(card(page, "Shaker")).toContainText(/200.kcal/)

  await page.goto(`/me?edit=${whey.id}`)
  for (const name of ["Calories", "Glucides", "Protéines", "Lipides"]) {
    await page.getByLabel(name).fill("")
  }
  await button(page, "Enregistrer").click()
  await expect(form(page)).toBeHidden()
  expect(changes.at(-1)).toEqual({ nutrition: null })
  await tab(page, "Repas").click()
  await expect(card(page, "Shaker")).toBeVisible()
  await expect(card(page, "Shaker")).not.toContainText("kcal")
})

test("a purchase that was typed is still there when nothing is deleted", async ({
  page,
}) => {
  await openMyProfile(page, { name: "Zinc" }, { name: "Fer" })
  await card(page, "Zinc").click()
  await page.getByRole("tab", { name: "Stock et achats" }).click()
  await page.getByLabel("Quantité").fill("60")
  await button(page, "Supprimer").click()
  await question(page).getByRole("button", { name: "Annuler" }).click()
  await expect(page.getByLabel("Quantité")).toHaveValue("60")

  // It is not lost without a question, and does not go with another supplement.
  await button(page, "Fermer").click()
  await question(page).getByRole("button", { name: "Quitter" }).click()
  await expect(sheet(page)).toBeHidden()
  await card(page, "Fer").click()
  await page.getByRole("tab", { name: "Stock et achats" }).click()
  await expect(page.getByLabel("Quantité")).toHaveValue("")
})

test("the second tab has its address, and Back closes the sheet", async ({
  page,
}) => {
  const [{ id }] = await openMyProfile(page, {
    name: "Zinc",
    timing: "Le matin",
  })
  await buy(page, id, 60)
  await page.reload()
  await card(page, "Zinc").click()
  await expect(sheet(page)).toContainText("Le matin")

  await page.getByRole("tab", { name: "Stock et achats" }).click()
  await expect(page).toHaveURL(/\?supplement=[0-9a-f-]{36}&tab=stock$/)
  await expect(sheet(page)).toContainText("Il te reste60 gélules")
  await expect(sheet(page)).not.toContainText("Le matin")
  await page.reload()
  await expect(
    page.getByRole("tab", { name: "Stock et achats", selected: true })
  ).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL("/me")
  await expect(sheet(page)).toBeHidden()

  // Its cross does the same: nothing of the sheet stays in the history.
  await card(page, "Zinc").click()
  await page.getByRole("tab", { name: "Stock et achats" }).click()
  await button(page, "Fermer").click()
  await expect(page).toHaveURL("/me")
  await page.goBack()
  await expect(page).toHaveURL("/")
})

test("a supplement is only deleted after a confirmation", async ({ page }) => {
  await openMyProfile(page, { name: "Zinc" }, { name: "Fer" })
  await card(page, "Zinc").click()
  await button(page, "Supprimer").click()

  await expect(question(page)).toHaveAccessibleName(/^Supprimer Zinc\s\?$/)
  await expect(button(page, "Annuler")).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(question(page)).toBeHidden()
  expect(await listMine(page)).toHaveLength(2)

  // The sheet comes back.
  await button(page, "Supprimer").click()
  await question(page).getByRole("button", { name: "Supprimer" }).click()

  await expect(toast(page, "Complément supprimé")).toBeVisible()
  await expect(question(page)).toBeHidden()
  await expect(card(page, "Zinc")).toHaveCount(0)
  await expect(tab(page, "Compléments")).toHaveText(/1$/)
  expect(await listMine(page)).toMatchObject([{ name: "Fer" }])
})

test("a supplement deleted elsewhere goes away", async ({ page }) => {
  const [{ id }] = await openMyProfile(page, { name: "Zinc" }, { name: "Fer" })
  await card(page, "Zinc").click()
  await page.route(`${API}/supplements/${id}`, (route) =>
    route.fulfill({ status: 404, json: { code: "not_found" } })
  )
  await page.route(`${API}/users/me/supplements`, (route) =>
    route.fulfill({ json: [] })
  )
  await button(page, "Supprimer").click()
  await question(page).getByRole("button", { name: "Supprimer" }).click()

  await expect(toast(page, "Ça n'existe plus.")).toBeVisible()
  await expect(question(page)).toBeHidden()
  await expect(card(page, "Zinc")).toHaveCount(0)
})

test("the menu opens the form from any page", async ({ page }) => {
  await openMyProfile(page)
  await page.goto("/")
  await menu(page).click()
  await page.getByRole("menuitem", { name: "Ajouter un complément" }).click()
  await expect(form(page)).toBeVisible()

  await button(page, "Annuler").click()
  await expect(page).toHaveURL("/")
  await expect(form(page)).toBeHidden()
})

test.describe("on a phone, in English", () => {
  test.use({
    locale: "en-GB",
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })

  test("a supplement is added, edited and deleted", async ({ page }) => {
    await page.goto("/register")
    await page
      .getByLabel("Username")
      .fill(`Test ${crypto.randomUUID()}`.slice(0, 18))
    await page.getByLabel("E-mail").fill(`${crypto.randomUUID()}@example.com`)
    await page.getByLabel("Password", { exact: true }).fill("a long password")
    await page.getByRole("button", { name: "Create my account" }).click()
    await expect(page).not.toHaveURL("/register")
    await page.goto("/me")

    await card(page, "Add a supplement").tap()
    await page.getByLabel("Name").fill("Zinc")
    await page.getByRole("button", { name: "Choose from the images" }).tap()
    // Both languages find it, and its name is in the one of the site.
    await page.getByLabel("Search for an image").fill("fer")
    await page.getByRole("button", { name: "Iron" }).tap()
    await expect(page.getByLabel("Name")).toHaveValue("Zinc")
    await page.getByRole("button", { name: "Remove the image" }).tap()
    await page.getByLabel("Amount").fill("1.5")
    await page.getByRole("button", { name: "Add the supplement" }).tap()
    await expect(toast(page, "Supplement added")).toBeVisible()
    await expect(card(page, "Zinc")).toContainText("1.5 capsules")

    await card(page, "Zinc").tap()
    await page.getByRole("link", { name: "Edit", exact: true }).tap()
    await expect(page.getByLabel("Amount")).toHaveValue("1.5")
    await page.getByLabel("Name").fill("Iron")
    await page.goBack()
    await expect(question(page)).toContainText("Leave without saving?")
    await page.getByRole("button", { name: "Stay" }).tap()
    await page.getByRole("button", { name: "Save" }).tap()
    await expect(sheet(page, "Iron")).toBeVisible()

    await page.getByRole("button", { name: "Delete" }).tap()
    await question(page).getByRole("button", { name: "Delete" }).tap()
    await expect(toast(page, "Supplement deleted")).toBeVisible()
    await expect(card(page, "Iron")).toHaveCount(0)
  })
})

test("changing the unit checks the nutrition again", async ({ page }) => {
  const [whey] = await openMyProfile(page, {
    name: "Whey",
    dose_unit: "gram",
    nutrition: { energy_kcal: 400, carbs: 8, protein: 80, fiber: 0, fat: 6 },
  })
  await page.goto(`/me?edit=${whey.id}`)
  await page.getByLabel("Lipides").fill("120")
  await button(page, "Enregistrer").click()
  await expect(form(page)).toContainText("Entre 0 et 100 g pour 100 g.")
  // The one that is wrong, not the first one.
  await expect(page.getByLabel("Lipides")).toBeFocused()

  await page.getByLabel("Lipides").fill("6")
  await page.getByLabel("Calories").fill("1200")
  await expect(form(page)).toContainText("Au plus 900 kcal pour 100 g.")
  await page.getByLabel("Unité").selectOption("scoop")
  await expect(form(page)).not.toContainText("Au plus 900 kcal")
})

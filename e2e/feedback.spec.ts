import { expect, test, type Locator, type Page } from "@playwright/test"

import type { components } from "../src/api/schema.d.ts"

import {
  API,
  callApi,
  holdAnswer,
  logIn,
  logOut,
  menu,
  signUp,
  visitAsAdmin,
  waitForOpening,
} from "./helpers.ts"
import { button, card, link, question, toast } from "./my-page.ts"

type Post = components["schemas"]["FeedbackResponse"]

test.use({ locale: "fr-FR" })

/** The other tests write in the same lists at the same time. */
const uniqueTitle = (text: string) =>
  `${text} ${crypto.randomUUID().slice(0, 8)}`

const addPost = (page: Page, post: Partial<Post> & { title: string }) =>
  callApi<Post>(page, "POST", "/feedback", {
    category: "idea",
    description: "Avec quelques détails.",
    ...post,
  })

const changeStatus = (page: Page, { id }: Post, body: object) =>
  callApi<Post>(page, "PUT", `/feedback/${id}/status`, body)

const radio = (place: Page | Locator, name: string) =>
  place.getByRole("radio", { name, exact: true })
const tab = (page: Page, name: string) =>
  page
    .getByRole("navigation", { name: "Idées ou bugs" })
    .getByRole("link", { name: new RegExp(`^${name}`) })
const sheet = (page: Page, title: string) =>
  page.getByRole("dialog", { name: title })
const cards = (page: Page) => page.getByRole("main").getByRole("article")
const vote = (page: Page, title: string) =>
  page.getByRole("button", { name: `« ${title} »` })

/** A new member, on the page of the ideas. */
async function openFeedback(page: Page) {
  await page.goto("/register")
  const member = await signUp(page)
  await page.goto("/feedback")
  await expect(
    cards(page).or(page.getByText("Lance la première idée")).first()
  ).toBeVisible()
  return member
}

/** A post of someone else, seen by a new member. */
async function openPostOfAnother(page: Page, post: Partial<Post> = {}) {
  await page.goto("/register")
  const { name } = await signUp(page)
  const added = await addPost(page, { title: uniqueTitle("Une idée"), ...post })
  await logOut(page)
  await page.goto("/register")
  const { email } = await signUp(page)
  await page.goto(`/feedback?post=${added.id}`)
  await expect(sheet(page, added.title)).toBeVisible()
  return { post: added, author: name, email }
}

test("a member suggests an idea, turns it into a bug, then deletes it", async ({
  page,
}) => {
  const title = uniqueTitle("Une liste de courses")
  await page.goto("/register")
  await signUp(page)
  await menu(page).click()
  await page.getByRole("menuitem", { name: "Idées et bugs" }).click()
  await expect(page).toHaveURL("/feedback")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Idées et bugs"
  )

  await test.step("sends it", async () => {
    await page.getByRole("link", { name: "Proposer une idée" }).first().click()
    await expect(page).toHaveURL("/feedback?add")
    await button(page, "Envoyer").click()
    await expect(page.getByText("Il faut un titre.")).toBeVisible()
    await expect(
      page.getByText("Décris ton idée en quelques mots.")
    ).toBeVisible()
    // The words follow what it is.
    await radio(page, "Bug").click()
    await expect(page.getByText("Raconte ce qui s'est passé.")).toBeVisible()
    await radio(page, "Idée").click()

    await page.getByLabel("Titre").fill(`  ${title}  `)
    await page.getByLabel("Description").fill("Ligne une.\n\nLigne deux.")
    await button(page, "Envoyer").click()
    await expect(page).toHaveURL("/feedback")
    await toast(page, "Idée envoyée").waitFor()
  })

  await test.step("opens it from the toast", async () => {
    await button(page, "Voir").click()
    await expect(sheet(page, title)).toContainText("En attente")
    await expect(sheet(page, title)).toContainText("Toi, aujourd'hui")
    await expect(sheet(page, title)).toContainText("0 vote")
    await expect(sheet(page, title)).toContainText(
      "On ne vote pas pour son propre retour."
    )
    await expect(button(page, "Voter")).toBeHidden()
  })

  await test.step("turns it into a bug", async () => {
    await link(page, "Modifier").click()
    await expect(page).toHaveURL(/\/feedback\?edit=/)
    await expect(page.getByLabel("Titre")).toHaveValue(title)
    await expect(page.getByLabel("Description")).toHaveValue(
      "Ligne une.\n\nLigne deux."
    )
    await radio(page, "Bug").click()
    await expect(
      page.getByRole("dialog", { name: "Modifier le bug" })
    ).toBeVisible()
    await button(page, "Enregistrer").click()
    await expect(page).toHaveURL("/feedback/bugs")
    await toast(page, "Modifications enregistrées").waitFor()
    await radio(page, "À moi").click()
    await expect(cards(page)).toHaveCount(1)
    await expect(card(page, title)).toBeVisible()
  })

  await test.step("deletes it", async () => {
    await card(page, title).click()
    await button(page, "Supprimer").click()
    await expect(question(page)).toContainText("Supprimer ce bug ?")
    await expect(question(page)).toContainText(
      `« ${title} » disparaîtra pour tout le monde. C'est définitif.`
    )
    await expect(sheet(page, title)).toBeHidden()
    await button(page, "Annuler").click()
    await expect(sheet(page, title)).toBeVisible()
    await button(page, "Supprimer").click()
    await question(page).getByRole("button", { name: "Supprimer" }).click()
    await toast(page, "Bug supprimé").waitFor()
    await expect(page).toHaveURL("/feedback/bugs")
    await expect(
      page.getByText("Tu n'as pas encore signalé de bug.")
    ).toBeVisible()
  })
})

/** A post that is still waiting, whose author has logged out. */
async function writePost(page: Page) {
  const { name, email } = await openFeedback(page)
  const post = await addPost(page, {
    title: uniqueTitle("Un classement"),
    category: "bug",
  })
  await logOut(page)
  return { post, name, email, address: `/feedback/bugs?post=${post.id}` }
}

test("an admin takes a post, which does not change any more", async ({
  page,
}) => {
  const { post, name, email, address } = await writePost(page)

  await visitAsAdmin(page, address)
  await expect(sheet(page, post.title)).toContainText(name)
  await expect(link(page, "Modifier")).toBeHidden()
  await expect(button(page, "Enregistrer")).toBeDisabled()
  await radio(sheet(page, post.title), "En cours").click()
  await button(page, "Enregistrer").click()
  await toast(page, "Statut enregistré").waitFor()
  await expect(page).toHaveURL("/feedback/bugs")
  await logOut(page)

  await page.goto(address)
  await logIn(page, email)
  await expect(sheet(page, post.title)).toContainText("En cours")
  await expect(sheet(page, post.title)).toContainText(
    "Un admin s'en occupe : ton texte ne change plus."
  )
  await expect(link(page, "Modifier")).toBeHidden()
  await expect(button(page, "Supprimer")).toBeHidden()
  // The address of the form does not help.
  await page.goto(`/feedback/bugs?edit=${post.id}`)
  await expect(cards(page).first()).toBeVisible()
  await expect(page.getByRole("dialog")).toBeHidden()
})

test("an admin declines a post and says why", async ({ page }) => {
  const { post, email, address } = await writePost(page)
  const why = "Ce n'est pas le but du site.\nMais merci !"

  await visitAsAdmin(page, address)
  const reason = page.getByLabel("Pourquoi ce refus")
  await expect(button(page, "Enregistrer")).toBeDisabled()
  await expect(reason).toBeHidden()
  await radio(sheet(page, post.title), "Abandonné").click()
  await reason.fill(why)
  // What was typed is not lost by mistake.
  await page.keyboard.press("Escape")
  await expect(question(page)).toContainText("Quitter")
  await button(page, "Rester").click()
  await expect(reason).toHaveValue(why)
  await button(page, "Enregistrer").click()
  await toast(page, "Statut enregistré").waitFor()

  await page.goto(address)
  await expect(reason).toHaveValue(why)
  await expect(button(page, "Enregistrer")).toBeDisabled()
  await page.keyboard.press("Escape")
  await logOut(page)

  await page.goto(address)
  await logIn(page, email)
  await expect(sheet(page, post.title)).toContainText("Abandonné")
  await expect(sheet(page, post.title)).toContainText("Pourquoi ce refus")
  await expect(sheet(page, post.title)).toContainText(
    "Ce n'est pas le but du site."
  )
  await expect(sheet(page, post.title)).toContainText("Les votes sont fermés.")
  await expect(link(page, "Modifier")).toBeHidden()
  await expect(button(page, "Supprimer")).toBeVisible()
})

test("an admin takes a post while its author edits it", async ({
  page,
  browser,
}) => {
  await openFeedback(page)
  const post = await addPost(page, { title: uniqueTitle("Planifier") })
  await page.goto(`/feedback?edit=${post.id}`)
  const form = page.getByRole("dialog", { name: "Modifier l'idée" })
  await form.getByLabel("Description").fill("Beaucoup plus de détails.")

  const other = await browser.newContext({ locale: "fr-FR" })
  const admin = await other.newPage()
  await visitAsAdmin(admin, "/")
  await changeStatus(admin, post, { status: "in_progress" })
  await other.close()

  await button(page, "Enregistrer").click()
  await expect(form.getByRole("alert")).toContainText("Trop tard pour modifier")
  await expect(form.getByRole("alert")).toContainText(
    "Un admin vient de passer ton retour « En cours »."
  )
  // It can still be copied.
  await expect(form.getByLabel("Description")).toHaveValue(
    "Beaucoup plus de détails."
  )
  await expect(button(page, "Enregistrer")).toBeHidden()
  await expect(button(page, "Annuler")).toBeHidden()
  await expect(
    form.getByRole("button", { name: "Fermer" }).last()
  ).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(form).toBeHidden()
  await expect(question(page)).toBeHidden()

  await page.goto(`/feedback?post=${post.id}`)
  await expect(sheet(page, post.title)).toContainText("Avec quelques détails.")
})

test("what changed in the meantime is refused, then shown", async ({
  page,
  browser,
}) => {
  const { post } = await openPostOfAnother(page)
  const other = await browser.newContext({ locale: "fr-FR" })
  const admin = await other.newPage()
  await visitAsAdmin(admin, "/")

  await changeStatus(admin, post, { status: "done" })
  await button(page, "Voter").click()
  await toast(page, "Les votes sont fermés.").waitFor()
  await expect(sheet(page, post.title)).toContainText("Appliqué")
  await expect(button(page, "Voter")).toBeHidden()

  await admin.goto(`/feedback?post=${post.id}`)
  await expect(sheet(admin, post.title)).toBeVisible()
  await button(admin, "Supprimer").click()
  await question(admin).getByRole("button", { name: "Supprimer" }).click()
  await toast(admin, "Idée supprimée").waitFor()
  await other.close()
  await page.reload()
  await expect(tab(page, "Idées")).toBeVisible()
  await expect(
    cards(page).or(page.getByText("Lance la première")).first()
  ).toBeVisible()
  await expect(page.getByRole("dialog")).toBeHidden()
})

test("the tabs, the order and the filters", async ({ page }) => {
  await openFeedback(page)
  const titles = [1, 2, 3].map((index) => uniqueTitle(`Idée ${index}`))
  for (const title of titles) await addPost(page, { title })
  const bug = await addPost(page, {
    title: uniqueTitle("Un bug"),
    category: "bug",
  })
  await page.reload()

  await page.getByLabel("Trier").selectOption("Les plus récents")
  await radio(page, "À moi").click()
  await expect(cards(page)).toHaveCount(3)
  await expect(cards(page).getByRole("heading")).toHaveText(titles.toReversed())
  await radio(page, "Appliqué").click()
  await expect(card(page, titles[0])).toBeHidden()

  await tab(page, "Bugs").click()
  await expect(page).toHaveURL("/feedback/bugs")
  await expect(page.getByLabel("Trier")).toHaveValue("date")
  await expect(radio(page, "Tout")).toBeChecked()
  await expect(radio(page, "Corrigé")).toBeVisible()
  await expect(
    page.getByRole("link", { name: "Signaler un bug" })
  ).toBeVisible()
  await radio(page, "À moi").click()
  await expect(card(page, bug.title)).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL("/feedback")
  await expect(radio(page, "Tout")).toBeChecked()
  await radio(page, "À moi").click()
  await expect(card(page, titles[2])).toBeVisible()
  // From the form of an idea to the tab of the bugs.
  await page.getByRole("link", { name: "Proposer une idée" }).click()
  await radio(page, "Bug").click()
  // Nothing was typed: nothing to lose.
  await page.keyboard.press("Escape")
  await expect(page).toHaveURL("/feedback")
  await page.getByRole("link", { name: "Proposer une idée" }).click()
  await radio(page, "Bug").click()
  await page.getByLabel("Titre").fill(uniqueTitle("Un autre bug"))
  await page.getByLabel("Description").fill("Il ne marche pas.")
  await button(page, "Envoyer").click()
  await expect(page).toHaveURL("/feedback/bugs")
  await toast(page, "Bug signalé").waitFor()
})

// One after the other: the posts of one would push those of the next off the first page.
test.describe("the first page", () => {
  test.describe.configure({ mode: "default" })

  test("a member votes, from the list and from the sheet, and takes it back", async ({
    page,
  }) => {
    const { post } = await openPostOfAnother(page)
    const { title } = post
    await expect(sheet(page, title)).toContainText("Ça te serait utile aussi ?")
    await button(page, "Voter").click()
    await expect(button(page, "Retirer mon vote")).toBeVisible()
    await expect(sheet(page, title)).toContainText("1 vote")
    await expect(sheet(page, title)).toContainText("Dont le tien.")
    await page.keyboard.press("Escape")
    await expect(page).toHaveURL("/feedback")

    // Among the newest, so that it is on the first page.
    await page.getByLabel("Trier").selectOption("Les plus récents")
    const capsule = vote(page, title)
    await expect(capsule).toHaveAccessibleName(
      `Retirer mon vote pour « ${title} », 1 vote`
    )
    await capsule.click()
    await expect(capsule).toHaveAccessibleName(
      `Voter pour « ${title} », 0 vote`
    )
    // With the keyboard, and the focus stays on it.
    await expect(capsule).toBeFocused()
    await page.keyboard.press("Space")
    await expect(capsule).toHaveAccessibleName(
      `Retirer mon vote pour « ${title} », 1 vote`
    )
    await expect(capsule).toBeFocused()

    await page.reload()
    await page.getByLabel("Trier").selectOption("Les plus récents")
    await expect(capsule).toHaveAccessibleName(/^Retirer mon vote/)
  })

  test("twenty posts come first, then the others", async ({ page }) => {
    await openFeedback(page)
    for (let index = 0; index < 21; index++) {
      await addPost(page, { title: `Idée numéro ${index}` })
    }
    await page.reload()
    await radio(page, "À moi").click()
    await expect(cards(page)).toHaveCount(20)
    await button(page, "Voir plus").click()
    await expect(cards(page)).toHaveCount(21)
    await expect(button(page, "Voir plus")).toBeHidden()
  })

  test("a vote stays, whatever was being read at that time", async ({
    page,
  }) => {
    await openFeedback(page)
    for (let index = 0; index < 20; index++) {
      await addPost(page, { title: `Bug numéro ${index}`, category: "bug" })
    }
    const { id, title } = await addPost(page, {
      title: uniqueTitle("Un bug"),
      category: "bug",
    })
    await logOut(page)
    await page.goto("/register")
    await signUp(page)
    await page.goto("/feedback/bugs")
    await page.getByLabel("Trier").selectOption("Les plus récents")
    const voted = `Retirer mon vote pour « ${title} », 1 vote`
    const notVoted = `Voter pour « ${title} », 0 vote`

    await test.step("the next page", async () => {
      const answer = await holdAnswer(page, "GET", /offset=20/)
      await button(page, "Voir plus").click()
      await vote(page, title).click()
      await expect(vote(page, title)).toHaveAccessibleName(voted)
      answer()
      await expect(cards(page).nth(20)).toBeVisible()
      await expect(vote(page, title)).toHaveAccessibleName(voted)
    })

    await test.step("its own sheet", async () => {
      const answer = await holdAnswer(page, "GET", new RegExp(`${id}$`))
      await card(page, title).click()
      await button(page, "Retirer mon vote").click()
      await expect(button(page, "Voter")).toBeVisible()
      const read = page.waitForResponse((response) =>
        response.url().endsWith(id)
      )
      answer()
      await read
      await expect(sheet(page, title)).toContainText("0 vote")
      await page.keyboard.press("Escape")
      await expect(vote(page, title)).toHaveAccessibleName(notVoted)
    })
  })
})

test("the first idea of the site", async ({ page }) => {
  await page.goto("/register")
  await signUp(page)
  await page.route(`${API}/feedback?*`, (route) =>
    route.fulfill({
      json: { items: [], total: 0, ideas_count: 0, bugs_count: 3 },
    })
  )
  await page.goto("/feedback")
  await expect(page.getByText("Lance la première idée")).toBeVisible()
  await expect(page.getByLabel("Trier")).toBeHidden()
  await expect(radio(page, "Tout")).toBeHidden()
  await expect(tab(page, "Idées")).toHaveText("Idées")
  await expect(tab(page, "Bugs")).toHaveText("Bugs\u00a03")

  await tab(page, "Bugs").click()
  await expect(page.getByText("Aucun bug avec ce statut.")).toBeVisible()
  await expect(page.getByLabel("Trier")).toBeVisible()
})

test("an address leads to its post, for those who are logged in", async ({
  page,
}) => {
  const { post, email } = await openPostOfAnother(page, { category: "bug" })
  await page.keyboard.press("Escape")
  await logOut(page)

  // In the other tab, and with someone who has to log in.
  await page.goto(`/feedback?post=${post.id}`)
  await expect(page).toHaveURL(/^[^?]*\/login\?next=/)
  await logIn(page, email)
  await expect(sheet(page, post.title)).toBeVisible()
  await page.goBack()
  await page.goto("/feedback?post=not-an-id")
  await expect(tab(page, "Idées")).toBeVisible()
  await expect(page.getByRole("dialog")).toBeHidden()

  // The form of someone else.
  await page.goto(`/feedback?edit=${post.id}`)
  await expect(tab(page, "Idées")).toBeVisible()
  await expect(page.getByRole("dialog")).toBeHidden()
})

test("a post in progress stays when its author deletes their account", async ({
  page,
}) => {
  const { post, author } = await openPostOfAnother(page)
  await expect(sheet(page, post.title)).toContainText(`${author}, aujourd'hui`)
  await page.keyboard.press("Escape")
  await logOut(page)
  await visitAsAdmin(page, "/")
  await changeStatus(page, post, { status: "in_progress" })
  await page.goto(`/users/${post.author!.id}`)
  await button(page, "Supprimer ce compte").click()
  await button(page, "Supprimer").click()
  await toast(page, "Compte supprimé").waitFor()
  await page.goto(`/feedback?post=${post.id}`)
  await expect(sheet(page, post.title)).toContainText(
    "Compte supprimé, aujourd'hui"
  )
  await expect(sheet(page, post.title)).not.toContainText(author)
})

test("nothing typed in the form is lost by mistake", async ({ page }) => {
  await openFeedback(page)
  await page.getByRole("link", { name: "Proposer une idée" }).first().click()
  await page.getByLabel("Titre").fill("Une idée")
  await page.goBack()
  await expect(question(page)).toContainText("Quitter")
  await button(page, "Rester").click()
  await expect(page.getByLabel("Titre")).toHaveValue("Une idée")
  await button(page, "Annuler").click()
  await button(page, "Quitter").click()
  await expect(page).toHaveURL("/feedback")
  await expect(page.getByRole("dialog")).toBeHidden()
})

test("an answer that comes late closes nothing else", async ({ page }) => {
  await visitAsAdmin(page, "/")
  const first = await addPost(page, { title: uniqueTitle("Une idée") })
  const second = await addPost(page, { title: uniqueTitle("Une autre") })
  await page.goto("/feedback")
  await radio(page, "À moi").click()

  await test.step("a status", async () => {
    await card(page, first.title).click()
    await radio(sheet(page, first.title), "En cours").click()
    const answer = await holdAnswer(page, "PUT", /\/status$/)
    await button(page, "Enregistrer").click()
    await page.keyboard.press("Escape")
    await expect(sheet(page, first.title)).toBeHidden()

    await card(page, second.title).click()
    await radio(sheet(page, second.title), "Abandonné").click()
    await page.getByLabel("Pourquoi ce refus").fill("Déjà prévu.")
    answer()
    await toast(page, "Statut enregistré").waitFor()
    await expect(page.getByLabel("Pourquoi ce refus")).toHaveValue(
      "Déjà prévu."
    )
    await page.keyboard.press("Escape")
    await button(page, "Quitter").click()
    await expect(page).toHaveURL("/feedback")
    await expect(card(page, first.title)).toContainText("En cours")
  })

  await test.step("a deletion", async () => {
    await card(page, second.title).click()
    await button(page, "Supprimer").click()
    const answer = await holdAnswer(page, "DELETE", /\/feedback\/[^/]+$/)
    await question(page).getByRole("button", { name: "Supprimer" }).click()
    await button(page, "Annuler").click()
    await expect(sheet(page, second.title)).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(sheet(page, second.title)).toBeHidden()
    answer()
    await toast(page, "Idée supprimée").waitFor()
    await expect(card(page, second.title)).toBeHidden()
    await expect(page).toHaveURL("/feedback")
  })
})

test("a post sent late does not change the filter", async ({ page }) => {
  await openFeedback(page)
  await addPost(page, { title: uniqueTitle("Une idée") })
  await page.reload()
  await page.getByRole("link", { name: "Proposer une idée" }).click()
  await page.getByLabel("Titre").fill(uniqueTitle("Une autre"))
  await page.getByLabel("Description").fill("Avec quelques détails.")
  const answer = await holdAnswer(page, "POST", /\/feedback$/)
  await button(page, "Envoyer").click()
  await page.keyboard.press("Escape")
  await button(page, "Quitter").click()
  await radio(page, "À moi").click()
  answer()
  await toast(page, "Idée envoyée").waitFor()
  await expect(radio(page, "À moi")).toBeChecked()
  await expect(cards(page)).toHaveCount(2)
})

test("a reason comes back after the question before deleting", async ({
  page,
}) => {
  await visitAsAdmin(page, "/")
  const post = await addPost(page, {
    title: uniqueTitle("Un classement"),
    category: "bug",
  })
  await page.goto("/feedback/bugs")
  await radio(page, "À moi").click()
  await card(page, post.title).click()
  const reason = page.getByLabel("Pourquoi ce refus")
  await radio(sheet(page, post.title), "Abandonné").click()
  await reason.fill("Déjà prévu.")
  await button(page, "Supprimer").click()
  await question(page).getByRole("button", { name: "Annuler" }).click()
  await expect(reason).toHaveValue("Déjà prévu.")

  // The Back button asks too.
  await button(page, "Supprimer").click()
  await expect(question(page)).toContainText("Supprimer ce bug ?")
  await page.goBack()
  await expect(question(page)).toContainText("Quitter")
  await button(page, "Rester").click()
  await expect(reason).toHaveValue("Déjà prévu.")

  await button(page, "Supprimer").click()
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await toast(page, "Bug supprimé").waitFor()
  await expect(sheet(page, post.title)).toBeHidden()
  await expect(page).toHaveURL("/feedback/bugs")
})

test("the focus is never lost", async ({ page }) => {
  await openFeedback(page)
  const { title } = await addPost(page, { title: uniqueTitle("Une idée") })
  await page.reload()
  await radio(page, "À moi").click()
  const add = page.getByRole("link", { name: "Proposer une idée" }).first()

  await card(page, title).focus()
  await page.keyboard.press("Enter")
  await expect(sheet(page, title)).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(card(page, title)).toBeFocused()

  await page.keyboard.press("Enter")
  await button(page, "Supprimer").click()
  await question(page).getByRole("button", { name: "Supprimer" }).click()
  await toast(page, "Idée supprimée").waitFor()
  await expect(add).toBeFocused()
})

test("a post that someone else deleted goes away, and the numbers follow", async ({
  page,
}) => {
  await openFeedback(page)
  const { id, title } = await addPost(page, { title: uniqueTitle("Une idée") })
  await page.reload()
  await radio(page, "À moi").click()
  await expect(cards(page)).toHaveCount(1)
  await callApi(page, "DELETE", `/feedback/${id}`)

  const lists = page.waitForResponse(/\/feedback\?.*mine=true/)
  await card(page, title).click()
  await expect(
    page.getByText("Tu n'as pas encore proposé d'idée.")
  ).toBeVisible()
  await expect(page.getByRole("dialog")).toBeHidden()
  await lists
})

test("what cannot be read says so", async ({ page }) => {
  const { post } = await openPostOfAnother(page)
  const fail = { status: 500, body: "" }

  await page.route(`${API}/feedback/${post.id}`, (route) => route.fulfill(fail))
  // In the other tab, whose list does not hold it.
  await page.goto(`/feedback/bugs?post=${post.id}`)
  await toast(page, "Quelque chose n'a pas marché.").waitFor()
  await expect(page.getByRole("dialog")).toBeHidden()

  // Without the profile, every vote would seem closed.
  await page.unrouteAll()
  await page.route(`${API}/users/me`, (route) => route.fulfill(fail))
  await page.reload()
  const alert = page.getByRole("main").getByRole("alert")
  await expect(alert).toContainText("Quelque chose n'a pas marché.")
  await page.unrouteAll()
  await button(page, "Réessayer").click()
  await expect(sheet(page, post.title)).toContainText("Ça te serait utile")
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test("an admin changes a status with a finger, or with a mouse", async ({
    page,
  }) => {
    await openFeedback(page)
    const post = await addPost(page, { title: uniqueTitle("Une idée") })
    await logOut(page)
    await visitAsAdmin(page, `/feedback?post=${post.id}`)
    await waitForOpening(page)
    await radio(sheet(page, post.title), "En cours").tap()
    await expect(radio(sheet(page, post.title), "En cours")).toBeChecked()
    // The sheet also follows the mouse down: it must not take this click.
    await radio(sheet(page, post.title), "Appliqué").click()
    await expect(radio(sheet(page, post.title), "Appliqué")).toBeChecked()
    await button(page, "Enregistrer").tap()
    await toast(page, "Statut enregistré").waitFor()
    await expect(page).toHaveURL("/feedback")
  })

  test("a reason stays when the phone is turned, and when it is selected", async ({
    page,
  }) => {
    const { post, address } = await writePost(page)
    await visitAsAdmin(page, address)
    await waitForOpening(page)
    await radio(sheet(page, post.title), "Abandonné").tap()
    const reason = page.getByLabel("Pourquoi ce refus")
    await reason.fill("Déjà prévu.")

    // A mouse, in a narrow window.
    const { x, y } = (await reason.boundingBox())!
    await page.mouse.move(x + 20, y + 10)
    await page.mouse.down()
    await page.mouse.move(x + 60, y + 300, { steps: 5 })
    await page.mouse.up()
    await expect(question(page)).toBeHidden()
    await expect(sheet(page, post.title)).toBeVisible()

    await page.setViewportSize({ width: 844, height: 390 })
    await expect(reason).toHaveValue("Déjà prévu.")
    await expect(radio(sheet(page, post.title), "Abandonné")).toBeChecked()
  })
})

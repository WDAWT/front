import { expect, test } from "vitest"

import { foodName, shortNames } from "./foods"

const food = (name: string, name_en: string | null = null) => ({
  name,
  name_en,
})
const RICE = food(
  "Riz blanc, cuit, sans sel ajouté",
  "Rice, white, cooked, no added salt"
)

test("the catalogue follows the language", () => {
  expect(foodName(RICE, "fr")).toBe("Riz blanc, cuit, sans sel ajouté")
  expect(foodName(RICE, "en")).toBe("Rice, white, cooked, no added salt")
})

test("what a member wrote is never translated", () => {
  expect(foodName(food("Skyr nature"), "en")).toBe("Skyr nature")
})

test.each([
  {
    names: [
      "Riz blanc, cuit, sans sel ajouté",
      "Poulet, filet sans peau grillé/poêlé, bio",
      "Haricot vert, cuit",
    ],
    text: "Riz blanc, poulet, haricot vert",
  },
  {
    names: ["Œuf dur", "Pain complet ou intégral (à la farine T150)"],
    text: "Œuf dur, pain complet ou intégral",
  },
  { names: ["Pain", "Œuf dur"], text: "Pain, œuf dur" },
  // Nothing comes before the parenthesis.
  { names: ["(Bio) Lait"], text: "(Bio) Lait" },
  { names: [], text: "" },
])("the short names are « $text »", ({ names, text }) => {
  expect(
    shortNames(
      names.map((name) => food(name)),
      "fr"
    )
  ).toBe(text)
})

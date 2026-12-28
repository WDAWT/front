import { expect, test } from "vitest"

import i18n from "./i18n"
import { copyName, listText, lowerFirst, shortList, upperFirst } from "./text"

test.each([
  ["kéfir", "Kéfir"],
  ["œuf dur", "Œuf dur"],
  ["", ""],
])("« %s » becomes « %s », and comes back", (small, capital) => {
  expect(upperFirst(small)).toBe(capital)
  expect(lowerFirst(capital)).toBe(small)
})

test.each([
  ["TFL gauche", "TFL gauche"],
  ["B12", "B12"],
  ["L'épaule", "l'épaule"],
  ["À droite", "à droite"],
  ["É", "é"],
])("inside a sentence, « %s » is « %s »", (text, inside) => {
  expect(lowerFirst(text)).toBe(inside)
})

test.each([
  ["fr", ["Journée ON"], "Journée ON"],
  ["fr", ["Journée ON", "Dimanche"], "Journée ON et Dimanche"],
  ["fr", ["ON", "OFF", "Dimanche"], "ON, OFF et Dimanche"],
  ["en", ["ON", "Sunday"], "ON and Sunday"],
])("in %s, %j is « %s »", (language, names, text) => {
  expect(listText(names, language)).toBe(text)
})

test.each([
  [["Riz blanc, cuit", "Poulet (filet), cuit"], "Riz blanc, poulet"],
  [["Pompes", "Dips sur banc", "Gainage"], "Pompes, dips sur banc, gainage"],
  [["TFL gauche", "B12"], "TFL gauche, B12"],
  // Nothing comes before.
  [["(Sans nom)"], "(Sans nom)"],
  [[], ""],
])("%j is « %s », on one line", (names, text) => {
  expect(shortList(names)).toBe(text)
})

test("the name of a copy says so, and is never too long", () => {
  const fr = i18n.getFixedT("fr")
  expect(copyName("Poulet et riz", fr)).toBe("Poulet et riz (copie)")
  expect(copyName("a".repeat(92), fr)).toBe(`${"a".repeat(92)} (copie)`)
  expect(copyName("a".repeat(93), fr)).toBe(`${"a".repeat(92)} (copie)`)
  expect(copyName(`${"a".repeat(91)} bcd`, fr)).toBe(
    `${"a".repeat(91)} (copie)`
  )
  // The API counts letters: one is not cut in two.
  expect([...copyName("🥑".repeat(100), fr)]).toHaveLength(100)
  const en = i18n.getFixedT("en")
  expect(copyName("a".repeat(100), en)).toHaveLength(100)
  // A chart has its own words.
  expect(copyName("Mes pecs", fr, "chart.copyName")).toBe("Mes pecs (copie)")
})

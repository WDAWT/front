import { expect, test } from "vitest"

import en from "./en.json"
import fr from "./fr.json"

/** Every text by its key, such as `nav.logIn`. */
function textsOf(group: object, prefix = ""): [key: string, text: string][] {
  return Object.entries(group).flatMap(([key, value]) =>
    typeof value === "string"
      ? [[prefix + key, value] as [string, string]]
      : textsOf(value, `${prefix}${key}.`)
  )
}

/** The variables of every text, without `{{count}}`: « once » says it too. */
function variablesOf(group: object) {
  return textsOf(group).map(([key, text]) => [
    key,
    text.match(/{{(?!count).+?}}/g)?.sort(),
  ])
}

test("both languages have the same texts, with the same variables", () => {
  expect(textsOf(fr).length).toBeGreaterThan(100)
  expect(Object.fromEntries(variablesOf(en))).toEqual(
    Object.fromEntries(variablesOf(fr))
  )
})

test("no text is empty", () => {
  const empty = [...textsOf(fr), ...textsOf(en)].filter(
    ([, text]) => text.trim() === ""
  )

  expect(empty).toEqual([])
})

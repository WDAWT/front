import { afterEach, expect, test, vi } from "vitest"

import i18n, { firstLanguage, setLanguage } from "./i18n"

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

test.each([
  { browser: "fr-FR", language: "fr" },
  { browser: "fr-CA", language: "fr" },
  { browser: "en-US", language: "en" },
  { browser: "de-DE", language: "en" },
])("starts in $language with a browser in $browser", (example) => {
  vi.spyOn(navigator, "language", "get").mockReturnValue(example.browser)

  expect(firstLanguage()).toBe(example.language)
})

test("remembers the language that was chosen", () => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("en-US")

  setLanguage("fr")

  expect(i18n.t("nav.logIn")).toBe("Se connecter")
  expect(document.documentElement.lang).toBe("fr")
  expect(firstLanguage()).toBe("fr")
})

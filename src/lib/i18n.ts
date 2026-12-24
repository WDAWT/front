import i18next from "i18next"
import { initReactI18next } from "react-i18next"

import en from "@/locales/en.json"
import fr from "@/locales/fr.json"

export type Language = "fr" | "en"

const STORAGE_KEY = "wdawt-language"

/** The last choice made in this browser. By default, the language of the browser if we speak it. */
export function firstLanguage(): Language {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored === "fr" || stored === "en") return stored
  return navigator.language.toLowerCase().startsWith("fr") ? "fr" : "en"
}

/** Only this browser remembers the language: the API does not. */
export function setLanguage(language: Language): void {
  localStorage.setItem(STORAGE_KEY, language)
  void i18next.changeLanguage(language)
}

i18next.on("languageChanged", (language) => {
  document.documentElement.lang = language
})

void i18next.use(initReactI18next).init({
  lng: firstLanguage(),
  resources: { fr: { translation: fr }, en: { translation: en } },
  // Both languages are in the page: there is nothing to wait for.
  initAsync: false,
  // React already escapes what it displays.
  interpolation: { escapeValue: false },
})

export default i18next

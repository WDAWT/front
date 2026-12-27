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

/**
 * This browser remembers it. When someone chooses it, `chooseLanguage` tells the API too, for the
 * restock e-mails.
 */
export function setLanguage(language: Language): void {
  localStorage.setItem(STORAGE_KEY, language)
  void i18next.changeLanguage(language)
}

/** For the e-mails, which come in the language of the site. */
export function currentLanguage(): Language {
  return i18next.language as Language
}

i18next.on("languageChanged", (language) => {
  document.documentElement.lang = language
})

void i18next.use(initReactI18next).init({
  lng: firstLanguage(),
  resources: { fr: { translation: fr }, en: { translation: en } },
  // React already escapes what it displays.
  interpolation: { escapeValue: false },
})

export default i18next

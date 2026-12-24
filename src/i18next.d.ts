import "i18next"

import type fr from "@/locales/fr.json"

// Makes the compiler refuse a text that does not exist.
declare module "i18next" {
  interface CustomTypeOptions {
    resources: { translation: typeof fr }
  }
}

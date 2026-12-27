import { LanguagesIcon, MoonIcon, SunIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { chooseLanguage } from "@/api/restock-emails"
import { Button } from "@/components/ui/button"
import { setTheme, useIsDark } from "@/lib/theme"

/** Shows the current language, and changes to the other one. */
export function LanguageButton({ className }: { className?: string }) {
  const { t, i18n } = useTranslation()

  return (
    <Button
      variant="ghost"
      className={className}
      aria-label={t("nav.changeLanguage")}
      onClick={() => chooseLanguage(i18n.language === "fr" ? "en" : "fr")}
    >
      <LanguagesIcon />
      {i18n.language.toUpperCase()}
    </Button>
  )
}

export function ThemeButton() {
  const { t } = useTranslation()
  const isDark = useIsDark()

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t(isDark ? "nav.toLight" : "nav.toDark")}
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
    </Button>
  )
}

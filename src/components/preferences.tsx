import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"
import { useId } from "react"
import { useTranslation } from "react-i18next"

import { chooseLanguage } from "@/api/restock-emails"
import { SettingsLine } from "@/components/settings-section"
import { Segment, Segments } from "@/components/ui/segments"
import { Switch } from "@/components/ui/switch"
import type { Language } from "@/lib/i18n"
import { JOKE_NAME, useJokeName } from "@/lib/site-name"
import { setTheme, useTheme } from "@/lib/theme"

/** Each one applies at once, and belongs to this browser. */
export function Preferences() {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const joke = useJokeName()
  const id = useId()

  return (
    <>
      <SettingsLine isWide>
        <b id={`${id}-language`}>{t("settings.language")}</b>
        <Segments
          aria-labelledby={`${id}-language`}
          value={i18n.language as Language}
          onValueChange={chooseLanguage}
        >
          <Segment value="fr" lang="fr">
            Français
          </Segment>
          <Segment value="en" lang="en">
            English
          </Segment>
        </Segments>
      </SettingsLine>
      <SettingsLine isWide>
        <b id={`${id}-theme`}>{t("settings.theme")}</b>
        <Segments
          aria-labelledby={`${id}-theme`}
          value={theme}
          onValueChange={setTheme}
        >
          <Segment value="light">
            <SunIcon />
            {t("settings.light")}
          </Segment>
          <Segment value="dark">
            <MoonIcon />
            {t("settings.dark")}
          </Segment>
          <Segment value="system">
            <MonitorIcon />
            {t("settings.system")}
          </Segment>
        </Segments>
      </SettingsLine>
      {joke.isAllowed && (
        <SettingsLine>
          <b id={`${id}-joke`}>{JOKE_NAME.short}</b>
          <Switch
            aria-labelledby={`${id}-joke`}
            checked={joke.isOn}
            onCheckedChange={joke.setIsOn}
          />
        </SettingsLine>
      )}
    </>
  )
}

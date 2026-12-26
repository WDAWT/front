import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"
import { useId } from "react"
import { useTranslation } from "react-i18next"

import type { Me } from "@/api/me"
import { SettingsLine } from "@/components/settings-section"
import { Segment, Segments } from "@/components/ui/segments"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { setLanguage, type Language } from "@/lib/i18n"
import { setTheme, useTheme } from "@/lib/theme"
import { useMySetting } from "@/lib/use-my-setting"

/** Each one applies at once. The API only keeps the first: the others belong to this browser. */
export function Preferences({ me }: { me?: Me }) {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const id = useId()

  return (
    <>
      <SettingsLine>
        <div>
          <b id={`${id}-reminders`}>{t("settings.reminders")}</b>
          <p
            id={`${id}-reminders-hint`}
            className="text-sm text-muted-foreground"
          >
            {t("settings.remindersHint")}
          </p>
        </div>
        {me ? (
          <RemindersSwitch
            isOn={me.restock_reminders_enabled}
            aria-labelledby={`${id}-reminders`}
            aria-describedby={`${id}-reminders-hint`}
          />
        ) : (
          <Skeleton className="h-7 w-12 shrink-0 rounded-full" />
        )}
      </SettingsLine>
      <SettingsLine isWide>
        <b id={`${id}-language`}>{t("settings.language")}</b>
        <Segments
          aria-labelledby={`${id}-language`}
          value={i18n.language as Language}
          onValueChange={setLanguage}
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
    </>
  )
}

type RemindersSwitchProps = {
  isOn: boolean
  "aria-labelledby": string
  "aria-describedby": string
}

function RemindersSwitch({ isOn, ...props }: RemindersSwitchProps) {
  const { value, isSaving, save } = useMySetting(
    "restock_reminders_enabled",
    isOn
  )

  return (
    <Switch
      checked={value}
      readOnly={isSaving}
      onCheckedChange={(value) => void save(value)}
      {...props}
    />
  )
}

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react"
import { useId, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { editMe, type Me } from "@/api/me"
import { Segment, Segments } from "@/components/ui/segments"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { showErrorToast } from "@/components/ui/toast"
import { errorKey } from "@/lib/errors"
import { setLanguage, type Language } from "@/lib/i18n"
import { setTheme, useTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"

/** Each one applies at once. The API only keeps the first: the others belong to this browser. */
export function Preferences({ me }: { me?: Me }) {
  const { t, i18n } = useTranslation()
  const theme = useTheme()
  const id = useId()

  return (
    <>
      <Line>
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
      </Line>
      <Line className="max-md:flex-wrap">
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
      </Line>
      <Line className="max-md:flex-wrap">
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
      </Line>
    </>
  )
}

function Line({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-5 not-first:border-t not-first:pt-5",
        className
      )}
    >
      {children}
    </div>
  )
}

type RemindersSwitchProps = {
  isOn: boolean
  "aria-labelledby": string
  "aria-describedby": string
}

function RemindersSwitch({ isOn, ...props }: RemindersSwitchProps) {
  const { t } = useTranslation()
  /** What was asked, until the API answers. */
  const [asked, setAsked] = useState<boolean>()

  async function turn(value: boolean) {
    setAsked(value)
    try {
      await editMe({ restock_reminders_enabled: value })
    } catch (error) {
      showErrorToast(t(errorKey(error)))
    } finally {
      setAsked(undefined)
    }
  }

  return (
    <Switch
      checked={asked ?? isOn}
      readOnly={asked !== undefined}
      onCheckedChange={(value) => void turn(value)}
      {...props}
    />
  )
}

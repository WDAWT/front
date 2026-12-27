import { useId } from "react"
import { useTranslation } from "react-i18next"

import { ApiError } from "@/api/client"
import { refreshMe, type Me } from "@/api/me"
import {
  turnRestockEmails,
  useRestockEmails,
  type RestockEmails,
} from "@/api/restock-emails"
import { CalendarLine } from "@/components/calendar-line"
import { LoadError } from "@/components/load-error"
import { RestockThreshold } from "@/components/restock-threshold"
import { SettingsLine } from "@/components/settings-section"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { showToast } from "@/components/ui/toast"
import { useConfirmationLink } from "@/lib/use-confirmation-link"
import { useMySetting, useSetting } from "@/lib/use-my-setting"

type StockRemindersProps = {
  me: Me
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
}

/** When the member is told to buy again. Each choice applies at once. */
export function StockReminders({ me, onChange }: StockRemindersProps) {
  return (
    <>
      <OnSite isOn={me.restock_reminders_enabled} />
      <ByEmail me={me} onChange={onChange} />
    </>
  )
}

function OnSite({ isOn }: { isOn: boolean }) {
  const { t } = useTranslation()
  const { value, isSaving, save } = useMySetting(
    "restock_reminders_enabled",
    isOn
  )
  const id = useId()

  return (
    <SettingsLine>
      <div>
        <b>{t("settings.onSite")}</b>
        <p id={id} className="text-sm text-muted-foreground">
          {t("settings.remindersHint")}
        </p>
      </div>
      <Switch
        checked={value}
        readOnly={isSaving}
        onCheckedChange={(value) => void save(value)}
        aria-label={t("settings.onSiteLabel")}
        aria-describedby={id}
      />
    </SettingsLine>
  )
}

function ByEmail({ me, onChange }: StockRemindersProps) {
  const { data: settings, error, refetch } = useRestockEmails()

  if (settings) {
    return <EmailReminders me={me} settings={settings} onChange={onChange} />
  }
  return (
    <SettingsLine>
      {error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : (
        <Skeleton className="h-11 w-full" />
      )}
    </SettingsLine>
  )
}

function EmailReminders({
  me: { email, email_verified: isConfirmed },
  settings,
  onChange,
}: StockRemindersProps & { settings: RestockEmails }) {
  const { t } = useTranslation()
  const { value, isSaving, save } = useSetting(settings.enabled, turn)
  const isOn = value && isConfirmed
  const link = useConfirmationLink(() =>
    showToast(t("email.linkSent", { email }))
  )
  const id = useId()

  async function turn(isOn: boolean) {
    try {
      await turnRestockEmails(isOn)
    } catch (error) {
      // The address was corrected on another device.
      if (error instanceof ApiError && error.code === "email_not_verified") {
        void refreshMe()
      }
      throw error
    }
  }

  async function change(isOn: boolean) {
    if (!(await save(isOn))) return
    showToast(t(isOn ? "settings.emailsOn" : "settings.emailsOff"))
  }

  function hint() {
    if (!isConfirmed) return t("settings.byEmailUnconfirmed")
    if (isOn) return t("settings.byEmailOn", { email })
    return t("settings.byEmailOff")
  }

  return (
    <>
      <SettingsLine>
        <div className="min-w-0">
          <b>{t("settings.byEmail")}</b>
          <p id={id} className="text-sm wrap-anywhere text-muted-foreground">
            {hint()}
          </p>
          {!isConfirmed && (
            <Button
              variant="link"
              size="sm"
              className="mt-0.5 -mb-2 -ml-2.5 min-h-9"
              {...link}
            >
              {t("email.getLink")}
            </Button>
          )}
        </div>
        <Switch
          checked={isOn}
          disabled={!isConfirmed}
          readOnly={isSaving}
          onCheckedChange={(value) => void change(value)}
          aria-label={t("settings.byEmailLabel")}
          aria-describedby={id}
        />
      </SettingsLine>
      {isOn && (
        <>
          <RestockThreshold settings={settings} onChange={onChange} />
          {settings.calendar && <CalendarLine calendar={settings.calendar} />}
        </>
      )}
    </>
  )
}

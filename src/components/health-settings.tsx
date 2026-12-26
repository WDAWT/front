import { EyeIcon } from "lucide-react"
import { useId, useState } from "react"
import { useTranslation } from "react-i18next"

import { countMyHealthEntries } from "@/api/health"
import type { Me } from "@/api/me"
import { SettingsLine } from "@/components/settings-section"
import { Button } from "@/components/ui/button"
import { AlertDialog, AlertDialogContent } from "@/components/ui/dialog"
import { Segment, Segments } from "@/components/ui/segments"
import { Switch } from "@/components/ui/switch"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { errorKey } from "@/lib/errors"
import { useLatest } from "@/lib/use-latest"
import { useMySetting } from "@/lib/use-my-setting"

/** How often the member fills in a health entry, and who reads them. Both apply at once. */
export function HealthSettings({ me }: { me: Me }) {
  return (
    <>
      <Frequency me={me} />
      <Sharing me={me} />
    </>
  )
}

function Frequency({ me }: { me: Me }) {
  const { t } = useTranslation()
  const { value, isSaving, save } = useMySetting(
    "health_frequency",
    me.health_frequency
  )
  const id = useId()

  return (
    <SettingsLine isWide>
      <div>
        <b>{t("settings.frequency")}</b>
        <p id={id} className="text-sm text-muted-foreground">
          {t(value === "daily" ? "settings.dailyHint" : "settings.weeklyHint")}
        </p>
      </div>
      <Segments
        aria-label={t("settings.frequencyLabel")}
        aria-describedby={id}
        value={value}
        readOnly={isSaving}
        onValueChange={async (next) => {
          if (await save(next)) showToast(t("common.saved"))
        }}
        className="md:shrink-0"
      >
        <Segment value="daily">{t("settings.daily")}</Segment>
        <Segment value="weekly">{t("settings.weekly")}</Segment>
      </Segments>
    </SettingsLine>
  )
}

function Sharing({ me }: { me: Me }) {
  const { t } = useTranslation()
  const { value, isSaving, save } = useMySetting(
    "health_shared",
    me.health_shared
  )
  const [isCounting, setIsCounting] = useState(false)
  /** How many entries the others are about to read. */
  const [asking, setAsking] = useState<number>()
  const count = useLatest(asking)
  const id = useId()

  async function change(isShared: boolean) {
    if (isShared) return ask()
    if (await save(false)) showToast(t("settings.nowPrivate"))
  }

  /** Some entries were written while nobody else could read them. */
  async function ask() {
    setIsCounting(true)
    try {
      const count = await countMyHealthEntries()
      if (count > 0) setAsking(count)
      else if (await save(true)) showToast(t("settings.willBeShared"))
    } catch (error) {
      showErrorToast(t(errorKey(error)))
    } finally {
      setIsCounting(false)
    }
  }

  /** Too late to say no once it is being saved. */
  function cancel() {
    if (!isSaving) setAsking(undefined)
  }

  async function confirm() {
    if (!(await save(true))) return
    setAsking(undefined)
    showToast(t("settings.nowShared"))
  }

  return (
    <SettingsLine>
      <div>
        <b id={`${id}-name`}>{t("settings.sharing")}</b>
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {t(value ? "settings.sharedHint" : "settings.privateHint")}
        </p>
      </div>
      <Switch
        checked={value}
        readOnly={isSaving || isCounting}
        onCheckedChange={(next) => void change(next)}
        aria-labelledby={`${id}-name`}
        aria-describedby={`${id}-hint`}
      />
      <AlertDialog open={asking !== undefined} onOpenChange={cancel}>
        <AlertDialogContent
          title={t("settings.shareTitle")}
          text={t("settings.shareText", { count })}
        >
          <Button variant="outline" disabled={isSaving} onClick={cancel}>
            {t("common.cancel")}
          </Button>
          <Button isPending={isSaving} onClick={() => void confirm()}>
            <EyeIcon />
            {t("settings.share")}
          </Button>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsLine>
  )
}

import { MailIcon } from "lucide-react"
import { useId, useRef, useState, type SubmitEvent } from "react"
import { useTranslation } from "react-i18next"

import { changeThreshold, type RestockEmails } from "@/api/restock-emails"
import { Notice } from "@/components/notice"
import { SettingsLine } from "@/components/settings-section"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { UnitInput } from "@/components/ui/input"
import { Segment, Segments } from "@/components/ui/segments"
import { showToast } from "@/components/ui/toast"
import { nextMorning, parseThreshold, THRESHOLDS } from "@/lib/restock-emails"
import { useSetting } from "@/lib/use-my-setting"
import { useNow } from "@/lib/use-now"
import { useUnsaved } from "@/lib/use-unsaved"

const OTHER = "other"

type RestockThresholdProps = {
  settings: RestockEmails
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
}

/** How many days before the end of a supplement the e-mail leaves: the same for all of them. */
export function RestockThreshold({
  settings,
  onChange,
}: RestockThresholdProps) {
  const { t } = useTranslation()
  const { value, isSaving, save } = useSetting(
    settings.threshold_days,
    changeThreshold
  )
  /** The field is there, even if one of the three choices is saved. */
  const [isTyping, setIsTyping] = useState(false)
  const [hasError, setHasError] = useState(false)
  const isOther = isTyping || !THRESHOLDS.includes(value)
  const segments = useRef<HTMLDivElement>(null)
  const morning = nextMorning(useNow())
  const id = useId()

  const count = settings.next_email_count
  const isFirst = !settings.calendar?.event

  function pick(choice: string) {
    setHasError(false)
    setIsTyping(choice === OTHER)
    if (choice !== OTHER && Number(choice) !== value) void keep(Number(choice))
  }

  async function keep(days: number): Promise<boolean> {
    const isSaved = await save(days)
    if (isSaved) showToast(t("common.saved"))
    return isSaved
  }

  function finishTyping(days: number, hasFocus: boolean) {
    setIsTyping(false)
    if (hasFocus && THRESHOLDS.includes(days)) {
      // The field goes away with the focus: it becomes one of the choices.
      const choices =
        segments.current?.querySelectorAll<HTMLElement>("[role=radio]")
      choices?.[THRESHOLDS.indexOf(days)].focus()
    }
  }

  return (
    <SettingsLine className="grid justify-stretch gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 max-md:grid max-md:justify-stretch">
        <div>
          <b>{t("settings.threshold")}</b>
          <p id={`${id}-hint`} className="text-sm text-muted-foreground">
            {t("settings.thresholdHint")}
          </p>
        </div>
        <Segments
          ref={segments}
          aria-label={t("settings.threshold")}
          aria-describedby={`${id}-hint ${id}-next`}
          value={isOther ? OTHER : String(value)}
          onValueChange={pick}
          className="max-md:grid max-md:grid-cols-4 max-md:*:min-w-0 max-md:*:px-1 md:shrink-0"
        >
          {THRESHOLDS.map((days) => (
            <Segment key={days} value={String(days)}>
              {t("settings.thresholdDays", { count: days })}
            </Segment>
          ))}
          <Segment value={OTHER}>{t("settings.otherThreshold")}</Segment>
        </Segments>
      </div>
      {isOther && (
        <ThresholdField
          days={value}
          hasError={hasError}
          onError={setHasError}
          isSaving={isSaving}
          onType={() => setIsTyping(true)}
          onSave={keep}
          onSaved={finishTyping}
          onChange={onChange}
        />
      )}
      {count > 0 && !hasError && (
        <div id={`${id}-next`}>
          <Notice
            icon={MailIcon}
            className="items-start rounded-[10px] bg-accent px-3.5 py-2.75 text-accent-foreground [&>svg]:mt-px"
          >
            {t(isFirst ? "settings.firstEmail" : "settings.nextEmail", {
              count,
              when: t(morning),
            })}
          </Notice>
        </div>
      )}
    </SettingsLine>
  )
}

type ThresholdFieldProps = {
  days: number
  hasError: boolean
  onError: (hasError: boolean) => void
  isSaving: boolean
  /** From then on, only the member can leave the field. */
  onType: () => void
  /** Says if the API has it. */
  onSave: (days: number) => Promise<boolean>
  /** Nothing else was typed meanwhile. */
  onSaved: (days: number, hasFocus: boolean) => void
  onChange: (hasChanges: boolean) => void
}

function ThresholdField({
  days,
  hasError,
  onError,
  isSaving,
  onType,
  onSave,
  onSaved,
  onChange,
}: ThresholdFieldProps) {
  const { t } = useTranslation()
  const [typed, setTyped] = useState<string>()
  const text = typed ?? String(days)
  const form = useRef<HTMLFormElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useUnsaved(text.trim() !== String(days), onChange)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (isSaving) return
    const next = parseThreshold(text)
    onError(next === undefined)
    if (next === undefined) return input.current?.focus()
    onType()
    if (!(await onSave(next)) || input.current?.value !== text) return
    setTyped(undefined)
    onSaved(next, form.current!.contains(document.activeElement))
  }

  return (
    <form ref={form} noValidate onSubmit={(event) => void submit(event)}>
      <Field
        label={t("settings.myThreshold")}
        hint={t("settings.myThresholdHint")}
        error={hasError ? t("errors.invalid_threshold") : undefined}
      >
        <div className="flex gap-2.5">
          <div className="w-37.5">
            <UnitInput
              ref={input}
              unit={t("settings.myThresholdUnit")}
              inputMode="numeric"
              autoComplete="off"
              maxLength={3}
              value={text}
              onChange={({ target }) => {
                setTyped(target.value)
                onType()
                onError(false)
              }}
              className="pr-15.5 tabular-nums"
            />
          </div>
          <Button type="submit" variant="outline" isPending={isSaving}>
            {t("common.save")}
          </Button>
        </div>
      </Field>
    </form>
  )
}

import { EyeIcon, LockIcon } from "lucide-react"
import { useEffect, useEffectEvent, useRef, useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ApiError, isNotFound, isOutdated } from "@/api/client"
import {
  addHealthEntry,
  editHealthEntry,
  refreshMyHealth,
  type HealthEntry,
  type HealthPeriods,
} from "@/api/health"
import { HealthPeriodsChoice } from "@/components/health-periods"
import {
  Areas,
  HealthQuestion,
  SleepTime,
  WeightField,
  YesOrNo,
} from "@/components/health-questions"
import { LeaveQuestion } from "@/components/leave-question"
import { Notice, NoticeLink } from "@/components/notice"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { ErrorText, Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ScaleInput } from "@/components/ui/scale"
import { Textarea } from "@/components/ui/textarea"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { errorKey, textOf } from "@/lib/errors"
import { entryName, SCORES, type EntryTime } from "@/lib/health"
import {
  answersOf,
  canChoose,
  changesOf,
  firstPeriod,
  hasAnswer,
  healthFieldsOf,
  MOST_AREAS,
  MOST_NOTES,
  nightKey,
  sleepError,
  weightError,
  type HealthFields,
} from "@/lib/health-form"
import { entryLink, useOpenOnPage } from "@/lib/opened"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

/** What the API refuses about the day, or about all the answers. */
const ENTRY_CODES = [
  "empty_health_entry",
  "health_entry_exists",
  "health_period_closed",
]

/** What is being filled in: a new entry, or one that is there. */
type Chosen = EntryTime & { entry?: HealthEntry }

type HealthFormProps = {
  /** The one to edit, or nothing to fill in another one. */
  entry?: HealthEntry
  /** What can be filled in. */
  periods: HealthPeriods
  isShared: boolean
  /** The day in Paris. */
  today: string
  /** The question before leaving the form is there. */
  isLeaving: boolean
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
  onSaved: () => void
}

/** The inside of a dialog. */
export function HealthForm({
  entry: opened,
  periods,
  isShared,
  today,
  isLeaving,
  onChange,
  onClose,
  onSaved,
}: HealthFormProps) {
  const { t, i18n } = useTranslation()
  const open = useOpenOnPage()
  // As it was when the form opened: only what is typed counts as a change.
  const [chosen, setChosen] = useState<Chosen>(() =>
    opened ? chosenOf(opened) : choiceOf(firstPeriod(periods))
  )
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isDirty, isSubmitting, isSubmitted, submitCount },
  } = useForm<HealthFields>({
    defaultValues: healthFieldsOf(chosen.entry, i18n.language),
  })
  const fields = useWatch({ control }) as HealthFields
  useUnsaved(isDirty, onChange)
  const isShown = useIsShown()

  function choiceOf(item: HealthPeriods["items"][number]): Chosen {
    const { starts_on, entry } = item
    return { period: periods.period, starts_on, entry: entry ?? undefined }
  }

  /** Another day, once it is sure that nothing is lost. */
  const [asked, setAsked] = useState<Chosen>()

  // Until something is chosen or typed, the form follows what can be filled in: another device can
  // have filled in this day, and midnight can pass.
  const [isFollowing, setIsFollowing] = useState(!opened)
  const follow = useEffectEvent(() => {
    if (isFollowing && !isDirty) show(choiceOf(firstPeriod(periods)))
  })
  useEffect(() => follow(), [periods])

  function choose(next: Chosen) {
    setIsFollowing(false)
    const isThere =
      next.starts_on === chosen.starts_on &&
      next.period === chosen.period &&
      next.entry?.id === chosen.entry?.id
    if (isThere) return
    if (isDirty && (chosen.entry || next.entry)) setAsked(next)
    else show(next)
  }

  function show(next: Chosen) {
    setAsked(undefined)
    setChosen(next)
    clearErrors("root")
    // Between two days that are not filled in, what was typed stays.
    if (chosen.entry || next.entry) {
      reset(healthFieldsOf(next.entry, i18n.language))
    }
  }

  async function save(fields: HealthFields) {
    if (!hasAnswer(fields)) return
    const { entry, period, starts_on } = chosen
    const answers = answersOf(fields)
    try {
      if (entry) {
        const changes = changesOf(entry, answers)
        if (Object.keys(changes).length > 0) {
          await editHealthEntry(entry.id, changes)
        }
        await refreshMyHealth()
        showToast(t("common.saved"))
      } else {
        const { id } = await addHealthEntry({ period, starts_on, ...answers })
        await refreshMyHealth()
        showToast(t("health.saved"), {
          label: t("common.view"),
          onClick: () => open(entryLink(id), "/me/health"),
        })
      }
      if (isShown.current) {
        onChange(false)
        onSaved()
      }
    } catch (error) {
      const message = errorKey(error)
      const isAboutEntry =
        error instanceof ApiError && ENTRY_CODES.includes(error.code)
      if (isAboutEntry) setError("root", { message })
      else showErrorToast(t(message))
      // Deleted in the meantime: saving again fills it in with what is still there.
      if (entry && isNotFound(error)) setChosen({ period, starts_on })
      // Midnight has passed, or it changed in another tab.
      if (isAboutEntry || isOutdated(error)) await refreshMyHealth()
    }
  }

  const entryError =
    isSubmitted && !hasAnswer(fields)
      ? t("errors.empty_health_entry")
      : textOf(errors.root, t)
  // It is at the end of a long form, and its button is always there.
  const errorText = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (entryError) errorText.current?.scrollIntoView({ block: "nearest" })
  }, [entryError, submitCount])

  const isWeek = chosen.period === "week"
  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(save)(event)}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader hint={entryName(chosen, i18n, today)}>
        {t(chosen.entry ? "health.editTitle" : "health.addTitle")}
      </DialogHeader>
      <DialogBody>
        {(!chosen.entry || canChoose(periods, chosen)) && (
          <HealthPeriodsChoice
            periods={periods}
            chosen={chosen.starts_on}
            onChoose={(item) => choose(choiceOf(item))}
            disabled={isSubmitting}
            today={today}
          />
        )}
        <p className="-mt-2 -mb-1.5 text-hint text-muted-foreground">
          {t("health.hint")}
        </p>
        <div>
          <HealthQuestion
            name={t("health.weight")}
            hint={isWeek ? t("health.averageWeight") : undefined}
          >
            {(labels) => (
              <WeightField
                error={textOf(errors.weight, t)}
                readOnly={isSubmitting}
                {...register("weight", { validate: weightError })}
                {...labels}
              />
            )}
          </HealthQuestion>
          <HealthQuestion
            name={t("health.sleepTime")}
            hint={t(nightKey(chosen, periods))}
          >
            {(labels) => (
              <SleepTime
                error={textOf(errors.hours, t)}
                readOnly={isSubmitting}
                hours={register("hours", {
                  validate: (_, fields) => sleepError(fields),
                  onChange: ({ target }) =>
                    setValue("hours", digitsOf(target.value), {
                      shouldDirty: true,
                    }),
                })}
                minutes={register("minutes", {
                  deps: "hours",
                  onChange: ({ target }) =>
                    setValue("minutes", digitsOf(target.value), {
                      shouldDirty: true,
                    }),
                })}
                {...labels}
              />
            )}
          </HealthQuestion>
          {SCORES.map(({ name, tone }) => (
            <HealthQuestion
              key={name}
              name={t(`health.${name}`)}
              hint={t(`health.${name}_ends`)}
            >
              {(labels) => (
                <Controller
                  control={control}
                  name={name}
                  render={({ field }) => (
                    <ScaleInput
                      value={field.value}
                      onChange={field.onChange}
                      tone={tone}
                      readOnly={isSubmitting}
                      {...labels}
                    />
                  )}
                />
              )}
            </HealthQuestion>
          ))}
          <HealthQuestion name={t("health.soreness")}>
            {(labels) => (
              <>
                <Controller
                  control={control}
                  name="has_soreness"
                  render={({ field }) => (
                    <YesOrNo
                      value={field.value}
                      onChange={field.onChange}
                      readOnly={isSubmitting}
                      {...labels}
                    />
                  )}
                />
                {fields.has_soreness && (
                  <div className="col-span-full grid gap-2.5">
                    <Field label={t("health.where")}>
                      <Input
                        maxLength={MOST_AREAS}
                        readOnly={isSubmitting}
                        autoComplete="off"
                        placeholder={t("health.whereExample")}
                        {...register("soreness_areas")}
                      />
                    </Field>
                    <Areas
                      text={fields.soreness_areas}
                      onChange={(text) =>
                        setValue("soreness_areas", text, { shouldDirty: true })
                      }
                      disabled={isSubmitting}
                    />
                  </div>
                )}
              </>
            )}
          </HealthQuestion>
          <div className="border-t pt-3.5">
            <Field label={t("health.otherNotes")}>
              <Textarea
                rows={3}
                maxLength={MOST_NOTES}
                readOnly={isSubmitting}
                placeholder={t(isWeek ? "health.notesWeek" : "health.notesDay")}
                {...register("notes")}
              />
            </Field>
          </div>
        </div>
        {entryError && (
          <ErrorText ref={errorText} role="alert">
            {entryError}
          </ErrorText>
        )}
        <Notice
          icon={isShared ? EyeIcon : LockIcon}
          action={
            <NoticeLink to="/settings#health">{t("common.change")}</NoticeLink>
          }
          className="-mb-2.5"
        >
          {t(isShared ? "health.shared" : "health.private")}
        </Notice>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" isPending={isSubmitting}>
          {t("common.save")}
        </Button>
      </DialogFooter>
      <LeaveQuestion
        question={
          // The other one asks the same.
          asked && !isLeaving
            ? {
                stay: () => setAsked(undefined),
                leave: () => show(asked),
              }
            : undefined
        }
      />
    </form>
  )
}

const chosenOf = (entry: HealthEntry): Chosen => ({
  period: entry.period,
  starts_on: entry.starts_on,
  entry,
})

const digitsOf = (text: string) => text.replace(/\D/g, "")

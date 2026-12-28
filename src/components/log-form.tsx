import { CheckIcon, PlusIcon } from "lucide-react"
import { useRef, useState, type FormEvent } from "react"
import { flushSync } from "react-dom"
import { useTranslation } from "react-i18next"

import { ApiError, isOutdated } from "@/api/client"
import type { Workout } from "@/api/members"
import { refreshMyTraining } from "@/api/my-training"
import {
  editWorkoutLog,
  useLastPerformances,
  validateWorkout,
} from "@/api/my-workout-logs"
import { refreshMyWorkouts } from "@/api/my-workouts"
import { RemoveButton } from "@/components/form-lines"
import { LoadError } from "@/components/load-error"
import { ColumnNames } from "@/components/task-fields"
import { TaskHead } from "@/components/task-list"
import { Button } from "@/components/ui/button"
import { DateInput } from "@/components/ui/date-input"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { ErrorText, Field } from "@/components/ui/field"
import { Input, UnitInput } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { showErrorToast } from "@/components/ui/toast"
import { shortDate } from "@/lib/dates"
import { errorKey, type ErrorKey } from "@/lib/errors"
import {
  capsOfDone,
  countSets,
  dayError,
  doneName,
  doneRepsError,
  doneSetName,
  doneTasks,
  hasLast,
  lastOf,
  lastText,
  logErrors,
  logTasksFrom,
  logTasksOf,
  MOST_DONE_SETS,
  musclesOf,
  musclesText,
  plannedSet,
  plannedText,
  withDone,
  withOneMoreSet,
  withoutSet,
  type LastPerformances,
  type LogTask,
  type WorkoutLog,
} from "@/lib/log"
import { isGroup } from "@/lib/task"
import { weightError } from "@/lib/task-form"
import { lowerFirst } from "@/lib/text"
import { useIsShown } from "@/lib/use-is-shown"
import { useReplaced } from "@/lib/use-replaced"
import { useUnsaved } from "@/lib/use-unsaved"
import { cn } from "@/lib/utils"

type LogFormProps = {
  /** Its programme. Nothing once it is deleted: a validated workout stays. */
  workout?: Workout
  /** The one to correct, or nothing to validate the workout. */
  log?: WorkoutLog
  /** The day in Paris. */
  today: string
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
  onSaved: (log: WorkoutLog) => void
}

/** The inside of a dialog: what was really done, set after set. */
export function LogForm({
  workout,
  log,
  today,
  onChange,
  onClose,
  onSaved,
}: LogFormProps) {
  const { t, i18n } = useTranslation()
  const { language } = i18n
  // As it was when the form opened: midnight can pass.
  const [firstDay] = useState(log?.done_on ?? today)
  const [day, setDay] = useState(firstDay)
  // Until something is typed, the sets follow the day: they start from the last time before it.
  const [typed, setTyped] = useState<LogTask[]>()
  const [isTried, setIsTried] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const isShown = useIsShown()

  const wrongDay = dayError(day, today)
  const before = useLastPerformances(
    log ? { logId: log.id } : { workoutId: workout!.id },
    wrongDay ? firstDay : day
  )

  const first = log
    ? logTasksFrom(log, workout, language)
    : before.data && logTasksOf(workout!, before.data, language)
  const tasks = typed ?? first
  const isDirty =
    day !== firstDay ||
    (typed !== undefined && JSON.stringify(typed) !== JSON.stringify(first))
  useUnsaved(isDirty, onChange)

  const form = useRef<HTMLFormElement>(null)
  const errors = tasks && isTried ? logErrors(tasks) : []

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!tasks || isSaving) return
    if (wrongDay || logErrors(tasks).length > 0) {
      flushSync(() => setIsTried(true))
      return showMistake(form.current!)
    }
    setIsSaving(true)
    try {
      const saved = await save(tasks)
      if (saved !== log) await refreshMyTraining()
      if (isShown.current) {
        onChange(false)
        onSaved(saved)
      }
    } catch (error) {
      // The clock of this device is ahead: the field says so.
      if (error instanceof ApiError && error.code === "future_workout") {
        setRefused("errors.future_workout")
      } else {
        showErrorToast(t(errorKey(error)))
      }
      if (isOutdated(error)) await refreshMyWorkouts()
      // Once it is saved, a click while the form closes must not save it again.
      setIsSaving(false)
    }
  }

  async function save(tasks: LogTask[]): Promise<WorkoutLog> {
    if (!log) {
      return validateWorkout(workout!.id, {
        done_on: day,
        tasks: doneTasks(tasks),
      })
    }
    const changes = {
      ...(day !== log.done_on && { done_on: day }),
      ...(JSON.stringify(tasks) !== JSON.stringify(first) && {
        tasks: doneTasks(tasks),
      }),
    }
    return Object.keys(changes).length > 0
      ? editWorkoutLog(log.id, changes)
      : log
  }

  /** What the API said about the day, until another one is chosen. */
  const [refused, setRefused] = useState<ErrorKey>()
  const dayMessage = (isTried ? wrongDay : undefined) ?? refused

  const name = log?.workout_name ?? workout!.name
  const title = log
    ? t("log.editTitle", {
        name,
        day: shortDate(log.done_on, language, today),
      })
    : t("log.addTitle", { name })
  // Which one it is comes with the last time.
  const intro = log
    ? t("log.editHint")
    : before.data &&
      t(hasLast(workout!, before.data) ? "log.addNext" : "log.addFirst", {
        name,
      })

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader>{title}</DialogHeader>
      <DialogBody>
        <div className="grid items-end gap-3 md:grid-cols-[190px_minmax(0,1fr)] md:gap-5">
          <Field
            label={t("log.day")}
            error={dayMessage ? t(dayMessage) : undefined}
          >
            <DateInput
              max={today}
              value={day}
              readOnly={isSaving}
              onValueChange={(value) => {
                setDay(value)
                setRefused(undefined)
              }}
            />
          </Field>
          <p className="flex items-center text-sm text-muted-foreground md:min-h-11">
            {intro}
          </p>
        </div>
        {before.error && (
          <LoadError
            error={before.error}
            onRetry={() => void before.refetch()}
          />
        )}
        {tasks ? (
          <ol className="grid gap-7.5">
            {tasks.map((_, index) => (
              <Task
                key={index}
                tasks={tasks}
                task={index}
                last={before.data}
                today={today}
                isTried={isTried}
                isSaving={isSaving}
                onChange={setTyped}
              />
            ))}
          </ol>
        ) : (
          !before.error && (
            <div aria-hidden="true" className="grid gap-3">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-11" />
              <Skeleton className="h-11" />
              <Skeleton className="h-11" />
            </div>
          )
        )}
        {errors.map((error) => (
          <ErrorText key={error} role="alert">
            {t(error)}
          </ErrorText>
        ))}
      </DialogBody>
      {tasks && <Total tasks={tasks} />}
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" isPending={isSaving} disabled={!tasks}>
          <CheckIcon />
          {t(log ? "common.save" : "workout.validate")}
        </Button>
      </DialogFooter>
    </form>
  )
}

/** The first field to correct or, without any, what is written at the end of the form. */
function showMistake(form: HTMLElement) {
  const field = form.querySelector<HTMLElement>('[aria-invalid="true"]')
  if (field) return field.focus()
  form
    .querySelector('[data-slot="error-text"]')
    ?.scrollIntoView({ block: "nearest" })
}

type TaskProps = {
  tasks: LogTask[]
  /** Its place. */
  task: number
  last?: LastPerformances
  today: string
  isTried: boolean
  isSaving: boolean
  onChange: (tasks: LogTask[]) => void
}

function Task(props: TaskProps) {
  const { tasks, task } = props
  const { method, exercises } = tasks[task]

  return (
    <li className="min-w-0">
      <TaskHead
        rank={task + 1}
        method={method}
        caps={capsOfDone(method, exercises)}
        className="mb-0.5"
      >
        {doneName(exercises)}
      </TaskHead>
      {exercises.map((_, index) => (
        <Exercise key={index} {...props} exercise={index} />
      ))}
    </li>
  )
}

type ExerciseProps = TaskProps & {
  /** Its place in the task. */
  exercise: number
}

function Exercise(props: ExerciseProps) {
  const { tasks, task, exercise, last, today, isSaving, onChange } = props
  const { t, i18n } = useTranslation()
  const { method, exercises } = tasks[task]
  const { exercise_id, name, sets } = exercises[exercise]
  const inGroup = isGroup(method)
  const before = lastOf(last, task, exercise, exercise_id)
  const isTopSet = method === "top_set"

  return (
    <div
      className={cn(
        "grid gap-2 [&+&]:mt-4.5",
        // Its name is under the ones of the task.
        inGroup && "pt-1.5"
      )}
    >
      {inGroup && <b className="-mb-1.5 font-semibold wrap-anywhere">{name}</b>}
      {last && (
        <p className="text-sm leading-[1.45] text-muted-foreground">
          {before
            ? t(before.method === method ? "log.last" : "log.lastAs", {
                method: lowerFirst(t(`task.${before.method}`)),
                day: shortDate(before.done_on, i18n.language, today),
                sets: lastText(before, i18n),
              })
            : t("log.firstTime")}
        </p>
      )}
      <ColumnNames className={cn(rowClassName, "-mb-1 whitespace-nowrap")}>
        <span />
        <span>{t("task.weight")}</span>
        <span>{t("task.reps")}</span>
      </ColumnNames>
      <ul className="contents">
        {sets.map((set, index) => {
          const label = doneSetName(method, index, i18n)
          const planned = plannedSet(exercises[exercise], set)
          const isTop = isTopSet && index === 0
          return (
            <li
              key={index}
              className={cn(
                rowClassName,
                isTop &&
                  "-mx-2 -ml-2.5 rounded-card bg-accent py-2.25 pr-2 pl-2.5 text-accent-foreground md:mr-0 md:-ml-3 md:pr-0 md:pl-3"
              )}
            >
              <span>
                <b className="block text-base leading-[1.35] font-semibold">
                  {label}
                </b>
                {planned && (
                  <span
                    className={cn(
                      "block text-hint leading-[1.35] tabular-nums",
                      !isTop && "text-muted-foreground"
                    )}
                  >
                    {t("log.planned", { set: plannedText(planned, i18n) })}
                  </span>
                )}
              </span>
              <SetInputs {...props} set={index} name={`${name}, ${label}`} />
              <RemoveButton
                title={t("log.notDone")}
                aria-label={t("log.remove", { name: `${name}, ${label}` })}
                disabled={isSaving}
                onRemove={() =>
                  onChange(withoutSet(tasks, task, exercise, index))
                }
                className={cn(
                  "max-md:w-9 [&_svg]:size-4.25",
                  isTop && "text-inherit"
                )}
              />
            </li>
          )
        })}
      </ul>
      {sets.length === 0 && (
        <p className="text-hint text-muted-foreground">{t("log.skipped")}</p>
      )}
      <Button
        variant="link"
        size="sm"
        data-add=""
        disabled={isSaving || sets.length >= MOST_DONE_SETS}
        onClick={() => onChange(withOneMoreSet(tasks, task, exercise))}
        className="-mt-0.5 -ml-2.5 justify-self-start"
      >
        <PlusIcon className="size-3.75" />
        {t(
          inGroup
            ? "log.addRound"
            : isTopSet && sets.length > 0
              ? "log.addBackOff"
              : "log.addSet"
        )}
      </Button>
    </div>
  )
}

const rowClassName =
  "grid grid-cols-[minmax(0,1fr)_92px_72px_36px] items-center gap-x-2 md:grid-cols-[minmax(0,1fr)_128px_128px_44px] md:gap-x-3"

type SetInputsProps = ExerciseProps & {
  /** Its place in the exercise. */
  set: number
  /** « Développé couché, Top set » */
  name: string
}

function SetInputs({ name, ...props }: SetInputsProps) {
  const { t } = useTranslation()
  const weight = useDoneField(props, "weight", weightError)
  const reps = useDoneField(props, "reps", doneRepsError)

  return (
    <>
      <UnitInput
        unit={t("task.weightUnit")}
        aria-label={t("task.weightOf", { name })}
        // At bodyweight.
        placeholder="–"
        inputMode="decimal"
        {...weight}
        className="pr-8 text-right tabular-nums max-md:pl-2 md:pr-9 max-md:[&+[data-slot=unit]]:right-2.75"
      />
      <Input
        aria-label={t("task.repsOf", { name })}
        inputMode="numeric"
        {...reps}
        className="text-right tabular-nums max-md:pr-2.75 max-md:pl-2"
      />
    </>
  )
}

function useDoneField(
  {
    tasks,
    task,
    exercise,
    set,
    isTried,
    isSaving,
    onChange,
  }: Omit<SetInputsProps, "name">,
  field: "weight" | "reps",
  errorOf: (text: string) => ErrorKey | undefined
) {
  const replace = useReplaced(tasks, onChange)
  const value = tasks[task].exercises[exercise].sets[set][field]
  return {
    value,
    onValueChange: (text: string) =>
      replace((before) => withDone(before, task, exercise, set, field, text)),
    "aria-invalid": (isTried && errorOf(value) !== undefined) || undefined,
    autoComplete: "off",
    maxLength: 12,
    readOnly: isSaving,
  }
}

/** At the bottom: it follows what is typed. */
function Total({ tasks }: { tasks: LogTask[] }) {
  const { t, i18n } = useTranslation()

  return (
    <div
      aria-live="polite"
      className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-1.5 border-t bg-muted px-4.5 py-3 md:gap-x-7 md:px-7 md:py-3.5"
    >
      <b className="text-xl leading-[1.3] font-bold tracking-[-0.015em] whitespace-nowrap tabular-nums">
        {t("task.setCount", { count: countSets(tasks) })}
      </b>
      <span className="text-muted-foreground">
        {musclesText(musclesOf(tasks), i18n)}
      </span>
    </div>
  )
}

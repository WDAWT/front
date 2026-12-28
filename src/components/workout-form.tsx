import { PlusIcon } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { useFieldArray, useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ApiError, isOutdated } from "@/api/client"
import { refreshLatestDietDays, type Workout } from "@/api/members"
import { addWorkout, editWorkout, refreshMyWorkouts } from "@/api/my-workouts"
import { Lines, MoveButtons, RemoveButton } from "@/components/form-lines"
import { LeaveQuestion } from "@/components/leave-question"
import { TaskForm } from "@/components/task-form"
import { TaskGlyph } from "@/components/task-glyph"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { ErrorText, Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { WorkoutTotal } from "@/components/workout-total"
import { errorKey, textOf } from "@/lib/errors"
import { useOpenOnPage, workoutLink, type SetBack } from "@/lib/opened"
import { nameError } from "@/lib/supplement-form"
import { capsOf, taskLine, taskName, type Task } from "@/lib/task"
import { copyName } from "@/lib/text"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"
import {
  MOST_TASKS,
  workoutFieldsOf,
  workoutOf,
  workoutProblem,
  type WorkoutFields,
} from "@/lib/workout-form"

/** What the API refuses about the tasks. */
const TASKS_CODES = ["empty_workout", "invalid_task"]

type WorkoutFormProps = {
  /** The one to edit or to copy, or nothing to create one. */
  workout?: Workout
  /** Creates another one, with the same tasks. */
  isCopy?: boolean
  /** The form of a task is a step above this one. */
  setBack: SetBack
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
  onSaved?: () => void
  /** As a step of the form of a day, which waits behind: it takes the new workout. */
  onAdded?: (workout: Workout) => void
}

/** The inside of a dialog. */
export function WorkoutForm({
  workout: current,
  isCopy = false,
  setBack,
  onChange,
  onClose,
  onSaved,
  onAdded,
}: WorkoutFormProps) {
  const { t } = useTranslation()
  const open = useOpenOnPage()
  // As it was when the form opened: only what is typed counts as a change.
  const [workout] = useState(current)
  const edited = isCopy ? undefined : workout
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting, isSubmitted },
  } = useForm<WorkoutFields>({
    defaultValues: {
      ...workoutFieldsOf(workout),
      ...(workout && isCopy && { name: copyName(workout.name, t) }),
    },
  })
  // Each task has its own form: the lines are always what this one holds.
  const {
    fields: tasks,
    append,
    update,
    move,
    remove,
  } = useFieldArray({ control, name: "tasks" })

  /** The rank of the task whose form takes the place of this one: a new one comes last. */
  const [step, setStep] = useState<number>()
  function openStep(step: number) {
    // Its form would stay in the place of this one, which is about to close.
    if (!isSubmitting) setStep(step)
  }
  const [isTaskChanged, setIsTaskChanged] = useState(false)
  const hasChanges = isDirty || isTaskChanged
  useUnsaved(hasChanges, onChange)
  const isShown = useIsShown()

  const isInDay = onAdded !== undefined
  const [isAsking, setIsAsking] = useState(false)
  function leave(reason?: string) {
    if (!isDirty) onClose()
    // A click beside what was typed is often a mistake.
    else if (reason !== "outside-press") setIsAsking(true)
  }
  useEffect(() => {
    // The step above has its own.
    if (!isInDay || step !== undefined) return
    setBack(leave)
    return () => setBack(undefined)
  })

  const lines = useRef<HTMLFieldSetElement>(null)
  function closeTask() {
    flushSync(() => setStep(undefined))
    // The button that opened it has the focus back.
    const buttons = lines.current!.querySelectorAll<HTMLElement>("[data-task]")
    const add = lines.current!.querySelector<HTMLElement>("[data-add]")
    ;(buttons[step!] ?? add)?.focus()
  }

  function keepTask(task: Task) {
    if (step! < tasks.length) update(step!, task)
    else append(task, { shouldFocus: false })
    closeTask()
  }

  async function save(fields: WorkoutFields) {
    if (workoutProblem(fields)) {
      lines.current!.querySelector<HTMLElement>("[data-add]")?.focus()
      return
    }
    try {
      if (edited) {
        if (isDirty) await editWorkout(edited.id, workoutOf(fields))
        await refreshMyWorkouts()
        refreshLatestDietDays()
        showToast(t("common.saved"))
      } else {
        const added = await addWorkout(workoutOf(fields))
        await refreshMyWorkouts()
        if (onAdded) {
          if (isShown.current) onAdded(added)
          return
        }
        showToast(t("workout.added"), {
          label: t("common.view"),
          onClick: () => open(workoutLink(added.id), "/me/workouts"),
        })
      }
      if (isShown.current) {
        onChange(false)
        onSaved?.()
      }
    } catch (error) {
      const message = errorKey(error)
      if (error instanceof ApiError && TASKS_CODES.includes(error.code)) {
        setError("root", { message })
      } else {
        showErrorToast(t(message))
        if (isOutdated(error)) await refreshMyWorkouts()
      }
    }
  }

  if (step !== undefined) {
    return (
      <TaskForm
        task={tasks[step]}
        setBack={setBack}
        onChange={setIsTaskChanged}
        onBack={closeTask}
        onDone={keepTask}
      />
    )
  }

  const problem = isSubmitted ? workoutProblem({ tasks }) : undefined
  const tasksError = problem ? t(problem) : textOf(errors.root, t)
  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(save)(event)}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader
        back={
          isInDay
            ? { label: t("workout.backToDay"), onClick: () => leave() }
            : undefined
        }
      >
        {t(edited ? "workout.editTitle" : "workout.addTitle")}
      </DialogHeader>
      <DialogBody>
        <Field label={t("form.name")} error={textOf(errors.name, t)}>
          <Input
            maxLength={100}
            autoComplete="off"
            placeholder={t("workout.nameExample")}
            {...register("name", { validate: nameError })}
          />
        </Field>
        <Field label={t("workout.description")} isOptional>
          <Textarea
            maxLength={2000}
            rows={2}
            placeholder={t("workout.descriptionExample")}
            {...register("description")}
          />
        </Field>
        <fieldset
          ref={lines}
          className="grid min-w-0 justify-items-start gap-2.5"
        >
          <legend className="mb-2.5 text-sm font-semibold">
            {t("workout.tasks")}
          </legend>
          {tasks.length > 0 ? (
            <Lines>
              {tasks.map((task, index) => (
                <TaskLine
                  key={task.id}
                  task={task}
                  index={index}
                  count={tasks.length}
                  onOpen={() => openStep(index)}
                  onMove={(to) => move(index, to)}
                  onRemove={() => remove(index)}
                />
              ))}
            </Lines>
          ) : (
            <p className="text-hint text-muted-foreground">
              {t("workout.noTask")}
            </p>
          )}
          <Button
            data-add=""
            variant="outline"
            disabled={tasks.length >= MOST_TASKS}
            onClick={() => openStep(tasks.length)}
          >
            <PlusIcon />
            {t("workout.addTask")}
          </Button>
          {tasksError && <ErrorText role="alert">{tasksError}</ErrorText>}
        </fieldset>
      </DialogBody>
      <WorkoutTotal tasks={tasks} />
      <DialogFooter>
        <Button
          variant="outline"
          onClick={() => (isInDay ? leave() : onClose())}
        >
          {t("common.cancel")}
        </Button>
        <Button
          type="submit"
          isPending={isSubmitting}
          onClick={(event) => {
            // On a phone, it takes the place of the button that keeps a task: the second tap was for it.
            if (event.detail > 1) event.preventDefault()
          }}
        >
          {t(edited ? "common.save" : "workout.submitAdd")}
        </Button>
      </DialogFooter>
      <LeaveQuestion
        question={
          isAsking
            ? { stay: () => setIsAsking(false), leave: onClose }
            : undefined
        }
      />
    </form>
  )
}

type TaskLineProps = {
  task: Task
  index: number
  count: number
  onOpen: () => void
  onMove: (to: number) => void
  onRemove: () => void
}

/** The whole line opens the task, except its buttons. On a phone, they are under it. */
function TaskLine({
  task,
  index,
  count,
  onOpen,
  onMove,
  onRemove,
}: TaskLineProps) {
  const { t, i18n } = useTranslation()
  const id = useId()
  const name = taskName(task)

  return (
    <li className="flex items-center border-t pr-1 first:border-t-0 max-md:flex-wrap max-md:justify-end max-md:pb-1">
      <button
        type="button"
        data-task=""
        aria-label={t("workout.edit", { name })}
        aria-describedby={id}
        onClick={onOpen}
        className="group flex min-h-16.5 min-w-0 items-center gap-3.5 py-2.25 pr-2 pl-3.5 text-left -outline-offset-2 max-md:basis-full max-md:pb-0.5 md:flex-1"
      >
        <TaskGlyph caps={capsOf(task)} className="w-11.5 md:w-15.5" />
        <span className="min-w-0 leading-[1.4]">
          <b className="block font-medium wrap-anywhere underline-offset-3 group-hover:underline">
            {name}
          </b>
          <span
            id={id}
            className="block text-sm leading-[1.4] text-muted-foreground"
          >
            <span className="font-semibold">
              {t(`task.${task.method}`)}
              {t("task.colon")}
            </span>
            {taskLine(task, i18n)}
          </span>
        </span>
      </button>
      <MoveButtons name={name} index={index} count={count} onMove={onMove} />
      <RemoveButton
        aria-label={t("meal.removeItem", { name })}
        onRemove={onRemove}
      />
    </li>
  )
}

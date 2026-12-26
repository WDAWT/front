import { CircleAlertIcon } from "lucide-react"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { flushSync } from "react-dom"
import { useTranslation } from "react-i18next"

import { LeaveQuestion } from "@/components/leave-question"
import { MethodChoice, MethodText } from "@/components/method-choice"
import { TaskExercises } from "@/components/task-exercises"
import { TaskGlyph } from "@/components/task-glyph"
import { TaskSets } from "@/components/task-sets"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { ErrorText } from "@/components/ui/field"
import { Warning } from "@/components/warning"
import type { SetBack } from "@/lib/opened"
import {
  capsOf,
  isGroup,
  taskLine,
  taskName,
  type Method,
  type Task,
} from "@/lib/task"
import {
  heavierSet,
  isTaskValid,
  lineErrors,
  newTask,
  taskFieldsOf,
  taskOf,
  withMethod,
} from "@/lib/task-form"
import { useReplaced } from "@/lib/use-replaced"
import { useUnsaved } from "@/lib/use-unsaved"

type TaskFormProps = {
  /** The one to edit, or nothing to add one. */
  task?: Task
  setBack: SetBack
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  /** Without changing the workout. */
  onBack: () => void
  /** The workout is not saved yet. */
  onDone: (task: Task) => void
}

/** A step of the form of a workout: what closes the dialog only leaves the step. */
export function TaskForm({
  task,
  setBack,
  onChange,
  onBack,
  onDone,
}: TaskFormProps) {
  const { t, i18n } = useTranslation()
  // As it was when the form opened: only what is typed counts as a change.
  const [first, setFirst] = useState(
    () => task && taskFieldsOf(task, i18n.language)
  )
  const [fields, setFields] = useState(first)
  const [isChoosing, setIsChoosing] = useState(task === undefined)
  const [isTried, setIsTried] = useState(false)
  const isDirty = JSON.stringify(fields) !== JSON.stringify(first)
  useUnsaved(isDirty, onChange)

  const [isAsking, setIsAsking] = useState(false)
  function leave(reason?: string) {
    if (isChoosing && fields) setIsChoosing(false)
    else if (!isDirty) onBack()
    // A click beside what was typed is often a mistake.
    else if (reason !== "outside-press") setIsAsking(true)
  }
  useEffect(() => {
    setBack(leave)
    return () => setBack(undefined)
  })

  // A method chosen by mistake takes nothing away.
  const replace = useReplaced(fields, setFields)
  function choose(method: Method) {
    if (task || isDirty) {
      replace((before) => before && withMethod(before, method))
    } else {
      // Nothing was typed: another method starts with its own sets.
      const fresh = newTask(method)
      setFirst(fresh)
      setFields(fresh)
    }
    setIsTried(false)
    setIsChoosing(false)
  }

  const form = useRef<HTMLFormElement>(null)
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!fields) return
    if (isTaskValid(fields)) return onDone(taskOf(fields))
    flushSync(() => setIsTried(true))
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }

  const back = { label: t("workout.backToWorkout"), onClick: () => leave() }
  if (isChoosing || !fields) {
    return (
      <>
        <DialogHeader back={back}>{t("task.pickMethod")}</DialogHeader>
        <MethodChoice method={fields?.method} onChoose={choose} />
      </>
    )
  }
  const preview = taskOf(fields, t("task.exercise"))
  const rank = heavierSet(fields)
  const props = { fields, onChange: setFields, isTried }
  return (
    <form
      ref={form}
      noValidate
      onSubmit={submit}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader back={back}>
        {t(task ? "task.editTitle" : "workout.addTask")}
      </DialogHeader>
      <DialogBody>
        <div className="flex items-center gap-3.5 rounded-card bg-muted py-3 pr-2 pl-4">
          <MethodText method={fields.method} />
          <Button variant="link" size="sm" onClick={() => setIsChoosing(true)}>
            {t("common.change")}
          </Button>
        </div>
        {isGroup(fields.method) ? (
          <TaskExercises {...props} />
        ) : (
          <TaskSets {...props} />
        )}
        {isTried &&
          lineErrors(fields).map((error) => (
            <ErrorText key={error} role="alert">
              {t(error)}
            </ErrorText>
          ))}
        {rank !== undefined && (
          <Warning role="status" icon={CircleAlertIcon}>
            {t("task.notLighter", { rank, previous: rank - 1 })}
          </Warning>
        )}
        <p className="text-hint text-muted-foreground">{t("task.hint")}</p>
      </DialogBody>
      <div
        aria-live="polite"
        className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 border-t bg-muted px-4.5 py-3 md:gap-x-7 md:px-7 md:py-3.5"
      >
        <TaskGlyph caps={capsOf(preview)} />
        <p>
          <b className="line-clamp-2 leading-normal font-strong wrap-anywhere">
            {taskName(preview)}
          </b>
          <span className="block text-sm leading-[1.45] text-muted-foreground">
            {taskLine(preview, i18n)}
          </span>
        </p>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={() => leave()}>
          {t("common.cancel")}
        </Button>
        <Button type="submit">
          {t(task ? "task.submitEdit" : "task.submitAdd")}
        </Button>
      </DialogFooter>
      <LeaveQuestion
        question={
          isAsking
            ? { stay: () => setIsAsking(false), leave: onBack }
            : undefined
        }
      />
    </form>
  )
}

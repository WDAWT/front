import {
  CircleAlertIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react"
import { useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { editExercise, setMuscles, useMyExercises } from "@/api/my-exercises"
import { refreshMyWorkouts } from "@/api/my-workouts"
import { DeleteExercise } from "@/components/delete-exercise"
import { ExerciseForm } from "@/components/exercise-form"
import { LoadError } from "@/components/load-error"
import { MuscleSelect } from "@/components/muscle-select"
import { NumberCell, NumberHead } from "@/components/nutrition-table"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableHead } from "@/components/ui/table"
import { showErrorToast } from "@/components/ui/toast"
import { Warning } from "@/components/warning"
import { shortDate, today } from "@/lib/dates"
import { errorKey } from "@/lib/errors"
import {
  guessMuscle,
  searchByName,
  setText,
  type Exercise,
} from "@/lib/exercise"
import { useSetting } from "@/lib/use-my-setting"
import { cn } from "@/lib/utils"

type MyExercisesProps = {
  isOpen: boolean
  onClose: (reason: string) => void
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  /** What opens above it. */
  children?: ReactNode
}

/** Those of the member, whatever the workouts that use them, with the muscle that each one works. */
export function MyExercises({
  isOpen,
  onClose,
  onChange,
  children,
}: MyExercisesProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(_, { reason }) => onClose(reason)}>
      <DialogContent className="md:max-w-220">
        <List onChange={onChange} />
        {children}
      </DialogContent>
    </Dialog>
  )
}

const ADD_ID = "add-exercise"
const editId = (id: string) => `edit-exercise-${id}`
const deleteId = (id: string) => `delete-exercise-${id}`

/** The button of this exercise, or the last one when it is gone. */
const buttonOf = (id: string | undefined) =>
  document.getElementById(id ?? ADD_ID) ?? document.getElementById(ADD_ID)

/** Each opening starts again, and it stays while it closes. */
type Opening = { exercise?: Exercise; isOpen: boolean; key: number }

function List({ onChange }: Pick<MyExercisesProps, "onChange">) {
  const { t } = useTranslation()
  const { data: exercises, error, refetch } = useMyExercises()
  const [query, setQuery] = useState("")
  const [form, setForm] = useState<Opening>()
  const [deleting, setDeleting] = useState<Exercise>()

  const found = searchByName(exercises ?? [], query)
  const open = (exercise?: Exercise) =>
    setForm((last) => ({ exercise, isOpen: true, key: (last?.key ?? 0) + 1 }))

  return (
    <>
      <div className="grid min-h-0 content-start gap-5 overflow-y-auto px-4.5 pt-5.5 pb-5 md:gap-6 md:px-7 md:pt-7 md:pb-6.5">
        <div className="pr-12">
          <DialogTitle className="text-2xl font-bold max-md:text-[22px]">
            {t("exercise.title")}
          </DialogTitle>
          <p className="mt-1.5 max-w-[68ch] text-muted-foreground">
            {t("exercise.text")}
          </p>
        </div>
        {error && <LoadError error={error} onRetry={() => void refetch()} />}
        {!exercises && !error && (
          <div aria-hidden="true" className="grid gap-3">
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
          </div>
        )}
        {exercises?.length === 0 && (
          <p className="text-muted-foreground">{t("exercise.none")}</p>
        )}
        {exercises && exercises.length > 0 && (
          <>
            <WithoutMuscle exercises={exercises} />
            <div className="relative -mb-1.5">
              <SearchIcon className="pointer-events-none absolute top-3.25 left-3.25 text-muted-foreground" />
              <Input
                aria-label={t("exercise.search")}
                placeholder={t("exercise.search")}
                maxLength={100}
                autoComplete="off"
                value={query}
                onValueChange={setQuery}
                className="pl-10"
              />
            </div>
            <ExerciseTable
              exercises={found}
              onEdit={open}
              onDelete={setDeleting}
            />
            {found.length === 0 && (
              <p role="status" className="text-muted-foreground">
                {t("exercise.noMatch", { query: query.trim() })}
              </p>
            )}
          </>
        )}
      </div>
      <DialogFooter>
        <Button id={ADD_ID} variant="outline" onClick={() => open()}>
          <PlusIcon />
          {t("exercise.create")}
        </Button>
      </DialogFooter>
      {form && (
        <ExerciseForm
          key={form.key}
          isOpen={form.isOpen}
          exercise={form.exercise}
          exercises={exercises ?? []}
          onChange={onChange}
          onClose={() => setForm({ ...form, isOpen: false })}
          finalFocus={() => buttonOf(form.exercise && editId(form.exercise.id))}
        />
      )}
      <DeleteExercise
        exercise={deleting}
        onClose={() => setDeleting(undefined)}
        finalFocus={(id) => buttonOf(deleteId(id))}
      />
    </>
  )
}

/** Their sets count for nobody. Those that the site can guess are filled in at once. */
function WithoutMuscle({ exercises }: { exercises: Exercise[] }) {
  const { t } = useTranslation()
  const [isPending, setIsPending] = useState(false)
  const bare = exercises.filter(({ muscle }) => muscle === null)
  if (bare.length === 0) return null

  const guessed = bare.flatMap(({ id, name }) => {
    const muscle = guessMuscle(name)
    return muscle ? [{ exercise_id: id, muscle }] : []
  })
  async function fill() {
    setIsPending(true)
    try {
      await setMuscles(guessed)
      await refreshMyWorkouts()
      // Its button goes away with what it filled in.
      buttonOf(undefined)?.focus()
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      await refreshMyWorkouts()
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Warning role="status" icon={CircleAlertIcon}>
      {t("exercise.withoutMuscle", { count: bare.length, name: bare[0].name })}
      {guessed.length > 0 && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => void fill()}
          className="mt-0.5 -mb-1.5 block min-h-8 font-strong underline underline-offset-3 disabled:opacity-70"
        >
          {t("exercise.fill")}
        </button>
      )}
    </Warning>
  )
}

type ExerciseTableProps = {
  exercises: Exercise[]
  onEdit: (exercise: Exercise) => void
  onDelete: (exercise: Exercise) => void
}

function ExerciseTable({ exercises, onEdit, onDelete }: ExerciseTableProps) {
  const { t } = useTranslation()

  return (
    <Table>
      <thead>
        <tr>
          <TableHead>{t("exercise.name")}</TableHead>
          <TableHead className="w-33 max-[374px]:w-29 md:w-46">
            {t("muscle.title")}
          </TableHead>
          <NumberHead className="w-[15%] max-md:hidden">
            {t("exercise.last")}
          </NumberHead>
          <NumberHead className="w-[16%] max-md:hidden">
            {t("exercise.record")}
          </NumberHead>
          <td className="w-26 border-b max-[374px]:w-18" />
        </tr>
      </thead>
      <TableBody>
        {exercises.map((exercise) => (
          <ExerciseRow
            key={exercise.id}
            exercise={exercise}
            onEdit={() => onEdit(exercise)}
            onDelete={() => onDelete(exercise)}
          />
        ))}
      </TableBody>
    </Table>
  )
}

type ExerciseRowProps = {
  exercise: Exercise
  onEdit: () => void
  onDelete: () => void
}

function ExerciseRow({ exercise, onEdit, onDelete }: ExerciseRowProps) {
  const { t, i18n } = useTranslation()
  const { id, name, workouts, last_done_on: last, best_set: best } = exercise
  const muscle = useSetting(exercise.muscle, async (muscle) => {
    await editExercise(id, { muscle })
    await refreshMyWorkouts()
  })

  return (
    <tr>
      <th
        scope="row"
        className="py-2 pr-2.5 leading-[1.4] wrap-anywhere *:first:font-strong"
      >
        <b>{name}</b>
        <span className="block text-sm leading-[1.4] text-muted-foreground">
          {workouts.length > 0
            ? workouts.join(", ")
            : t("exercise.inNoWorkout")}
        </span>
      </th>
      <td>
        <MuscleSelect
          aria-label={t("muscle.of", { name })}
          value={muscle.value}
          onChange={(value) => void muscle.save(value)}
          none={t("muscle.toPick")}
          className={cn(
            "h-9.5 pr-8 pl-2.75 text-base",
            muscle.value === null && "border-warning-foreground"
          )}
        />
      </td>
      <NumberCell className="max-md:hidden">
        {last ? shortDate(last, i18n.language, today()) : "–"}
      </NumberCell>
      <NumberCell className="max-md:hidden">
        {best ? setText(best, i18n) : "–"}
      </NumberCell>
      <td className="text-right whitespace-nowrap *:-mr-2.5">
        <Button
          id={editId(id)}
          variant="ghost"
          size="icon"
          className={iconClassName}
          aria-label={t("exercise.renameOf", { name })}
          onClick={onEdit}
        >
          <PencilIcon />
        </Button>
        <Button
          id={deleteId(id)}
          variant="ghost"
          size="icon"
          className={iconClassName}
          aria-label={t("exercise.deleteOf", { name })}
          onClick={onDelete}
        >
          <Trash2Icon />
        </Button>
      </td>
    </tr>
  )
}

const iconClassName = "text-muted-foreground [&_svg]:size-4.25"

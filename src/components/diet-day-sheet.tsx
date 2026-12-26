import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link, type LinkProps } from "react-router"

import type { DietDay, Meal, Workout } from "@/api/members"
import { DayKindBadge } from "@/components/day-kind"
import { DietSheet } from "@/components/diet-sheet"
import { LargeHoursRack } from "@/components/hours-rack"
import { NutritionCells, NutritionHeads } from "@/components/nutrition-table"
import { SupplementMini } from "@/components/supplement-mini"
import { TaskList } from "@/components/task-list"
import { Table, TableBody, TableHead } from "@/components/ui/table"
import { WorkoutMini } from "@/components/workout-mini"
import { holdsMeals, holdsWorkout, slotsOf } from "@/lib/diet-day"
import { amountOf } from "@/lib/dose"
import { mealText } from "@/lib/meal"
import { hasEnergy } from "@/lib/nutrition"
import { mealOfDayLink, workoutOfDayLink } from "@/lib/opened"
import { timeText } from "@/lib/times"
import { cn } from "@/lib/utils"
import { exerciseCount, exercisesText, taskCount } from "@/lib/workout"

type DietDaySheetProps = {
  isOpen: boolean
  /** Still there while the sheet closes. */
  day?: DietDay
  /** For its owner: picks another workout when the one of the day was deleted. */
  editLink?: LinkProps
  onClose: (reason: string) => void
  /** At the bottom, for its owner or an admin. */
  buttons?: ReactNode
  /** One of its meals or its workout, above it. */
  children?: ReactNode
}

export function DietDaySheet({
  isOpen,
  day,
  editLink,
  onClose,
  buttons,
  children,
}: DietDaySheetProps) {
  const { t } = useTranslation()

  return (
    <DietSheet
      isOpen={isOpen}
      onClose={onClose}
      item={day}
      chip={day && <DayKindBadge kind={day.kind} isInTitle />}
      text={day && t("members.meals", { count: day.meals.length })}
      buttons={buttons}
      above={children}
    >
      {day && (
        <>
          <LargeHoursRack
            times={day.meals.map(({ time }) => time)}
            workoutTime={day.workout?.time}
          />
          {!holdsMeals(day.kind) ? (
            <OnlyWorkout day={day} editLink={editLink} />
          ) : slotsOf(day).length > 0 ? (
            <Slots day={day} editLink={editLink} />
          ) : (
            <p className="text-muted-foreground">{t("day.noMeals")}</p>
          )}
        </>
      )}
    </DietSheet>
  )
}

type DayProps = { day: DietDay; editLink?: LinkProps }

/** One line that opens the workout, then its tasks. */
function OnlyWorkout({ day, editLink }: DayProps) {
  const { t, i18n } = useTranslation()
  if (!day.workout) return null
  const { time, workout } = day.workout
  const link = workout ? workoutOfDayLink(day.id, workout.id) : editLink

  const className =
    "group flex items-center gap-3 rounded-tile bg-muted px-4 py-3.5"
  const content = (
    <>
      <WorkoutMini className="bg-popover" />
      <span>
        <b className="block font-strong wrap-anywhere underline-offset-3 group-[a]:group-hover:underline">
          {`${timeText(time, i18n.language)}, ${workout?.name ?? t("day.workoutGone")}`}
        </b>
        <span className="text-sm leading-[inherit] text-muted-foreground">
          {workout
            ? `${taskCount(workout.tasks, i18n)}, ${exerciseCount(workout.tasks, i18n)}`
            : t("day.workoutGoneText")}
        </span>
      </span>
    </>
  )
  return (
    <>
      {link ? (
        <Link {...link} className={className}>
          {content}
        </Link>
      ) : (
        <p className={className}>{content}</p>
      )}
      {workout && <TaskList tasks={workout.tasks} />}
    </>
  )
}

/** The meals and the workout, in the order of their times. */
function Slots({ day, editLink }: DayProps) {
  const { t, i18n } = useTranslation()

  return (
    // On a phone, the names take what the two other columns leave.
    <Table className="max-md:table-fixed">
      <thead>
        <tr>
          <TableHead
            className={cn(
              "w-[10%]",
              // English times are longer.
              i18n.language === "en" ? "max-md:w-19" : "max-md:w-[55.65px]"
            )}
          >
            {t("day.time")}
          </TableHead>
          <TableHead className="w-[42%] max-md:w-auto">
            {t(holdsWorkout(day.kind) ? "day.mealsAndWorkout" : "day.meal")}
          </TableHead>
          <NutritionHeads
            className="w-[10%] max-md:w-[78.13px]"
            lastClassName="w-[9%]"
          />
        </tr>
      </thead>
      <TableBody className="[&_td,&_th]:py-3.25 [&_td,&_th]:align-top">
        {slotsOf(day).map(({ time, meal, workout }) => (
          <tr key={`${time} ${meal?.id ?? "workout"}`}>
            <th scope="row" className="pr-2.5 leading-[1.4] whitespace-nowrap">
              <b className="font-strong">{timeText(time, i18n.language)}</b>
            </th>
            <td>
              <div className="grid justify-items-start gap-0.5 pr-2.5">
                {meal ? (
                  <MealSlot dayId={day.id} meal={meal} />
                ) : (
                  <WorkoutSlot
                    dayId={day.id}
                    workout={workout}
                    editLink={editLink}
                  />
                )}
              </div>
            </td>
            <NutritionCells
              values={meal && hasEnergy(meal.totals) ? meal.totals : null}
            />
          </tr>
        ))}
      </TableBody>
    </Table>
  )
}

function MealSlot({ dayId, meal }: { dayId: string; meal: Meal }) {
  const { i18n } = useTranslation()

  return (
    <>
      <Link {...mealOfDayLink(dayId, meal.id)} className={linkClassName}>
        {meal.name}
      </Link>
      {(meal.foods.length > 0 || meal.supplements.length === 0) && (
        <p className={textClassName}>{mealText(meal, i18n)}</p>
      )}
      {meal.supplements.length > 0 && (
        <ul className={moreClassName}>
          {meal.supplements.map(({ quantity, supplement }) => (
            <li
              key={supplement.id}
              className="inline-flex items-center gap-2 wrap-anywhere"
            >
              <SupplementMini url={supplement.image_url} size="xs" />
              {`${supplement.name}, ${amountOf(quantity, supplement.dose_unit, i18n)}`}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

type WorkoutSlotProps = {
  dayId: string
  /** `null` when it was deleted. */
  workout: Workout | null
  editLink?: LinkProps
}

function WorkoutSlot({ dayId, workout, editLink }: WorkoutSlotProps) {
  const { t, i18n } = useTranslation()

  if (!workout) {
    const name = t("day.workoutGone")
    return (
      <>
        {editLink ? (
          <Link {...editLink} className={linkClassName}>
            {name}
          </Link>
        ) : (
          <p className="font-strong">{name}</p>
        )}
        <p className={textClassName}>{t("day.workoutGoneText")}</p>
      </>
    )
  }
  return (
    <>
      <Link {...workoutOfDayLink(dayId, workout.id)} className={linkClassName}>
        {workout.name}
      </Link>
      <p className={textClassName}>{exercisesText(workout)}</p>
      <p className={cn(moreClassName, "items-center gap-x-2")}>
        <WorkoutMini className="size-6.5 rounded-lg" />
        {`${taskCount(workout.tasks, i18n)}, ${exerciseCount(workout.tasks, i18n)}`}
      </p>
    </>
  )
}

const linkClassName =
  "font-strong wrap-anywhere underline-offset-3 hover:underline"
const textClassName =
  "text-sm leading-[1.45] wrap-anywhere text-muted-foreground"
const moreClassName =
  "mt-1.75 flex flex-wrap gap-x-4 gap-y-1.5 text-sm leading-[1.4]"

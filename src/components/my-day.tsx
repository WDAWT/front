import { PencilIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { useMe } from "@/api/me"
import type { DietDay } from "@/api/members"
import { useMyDietDays } from "@/api/my-diet-days"
import { useMySupplements } from "@/api/my-supplements"
import { useMyWorkouts } from "@/api/my-workouts"
import { BuyAgain } from "@/components/buy-again"
import { DaySlots } from "@/components/day-slots"
import { EnergyTotal } from "@/components/diet-sheet"
import { EmptyDay } from "@/components/empty-day"
import { EnergySplit } from "@/components/energy-split"
import { LargeHoursRack } from "@/components/hours-rack"
import { LoadError } from "@/components/load-error"
import { MyHealthNow } from "@/components/my-health-now"
import { MyWorkoutNow } from "@/components/my-workout-now"
import { Nutrients } from "@/components/nutrients"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardTitle } from "@/components/ui/card"
import { Segment, Segments } from "@/components/ui/segments"
import { Skeleton } from "@/components/ui/skeleton"
import { dayOf } from "@/lib/dates"
import { hasEnergy } from "@/lib/nutrition"
import { ADD_LINK, editLink, onPage } from "@/lib/opened"
import { toBuyAgain } from "@/lib/stock"
import { useKept } from "@/lib/use-kept"
import { cn } from "@/lib/utils"

/** What to eat, to take and to lift today, then what to buy again and how you feel. */
export function MyDay({
  now,
  me,
}: {
  now: Date
  me: ReturnType<typeof useMe>
}) {
  const { t } = useTranslation()
  const days = useMyDietDays()
  const supplements = useMySupplements()
  const today = dayOf(now)
  const missing = toBuyAgain(supplements.data ?? [], today)

  // The next visit starts with the first one again.
  const [chosenId, setChosenId] = useKept<string | undefined>("day", undefined)
  const day = days.data?.find(({ id }) => id === chosenId) ?? days.data?.[0]

  // Without a day, the first step depends on your meals, then on your workouts.
  const isFirst = days.data?.length === 0
  const hasMeals = Boolean(me.data?.meals_count)
  const workouts = useMyWorkouts({
    subscribed: isFirst && !me.isPending && !hasMeals,
  })
  const isPending =
    days.isPending ||
    (isFirst && (me.isPending || (!hasMeals && workouts.isPending)))
  // Without the workouts, nothing says what comes first.
  const failed =
    isFirst && !hasMeals && workouts.isLoadingError ? workouts : days
  const hasTotal = day !== undefined && hasEnergy(day.totals)

  return (
    <div className="grid items-start gap-3 md:gap-3.5 lg:grid-cols-3">
      <Card aria-label={t("home.title")} className="lg:col-span-2">
        {failed.error && (
          <LoadError
            error={failed.error}
            onRetry={() => void failed.refetch()}
            className={cn(failed.data && "mb-5")}
          />
        )}
        {isPending && <DaySkeleton />}
        {days.data &&
          failed.data &&
          !isPending &&
          (day ? (
            <>
              {days.data.length > 1 && (
                <DayChoice days={days.data} day={day} onChoose={setChosenId} />
              )}
              <LargeHoursRack
                times={day.meals.map(({ time }) => time)}
                workoutTime={day.workout?.time}
              />
              <DaySlots day={day} now={now} />
            </>
          ) : (
            <FirstDay isReady={hasMeals || Boolean(workouts.data?.length)} />
          ))}
      </Card>
      <div className="grid gap-3 md:gap-3.5">
        {hasTotal && (
          <Card>
            <CardTitle>{t("home.total")}</CardTitle>
            <div className="mb-3.5">
              <EnergyTotal totals={day.totals} />
            </div>
            <div className="mb-2">
              <EnergySplit totals={day.totals} size="lg" />
            </div>
            <Nutrients totals={day.totals} layout="rows" />
          </Card>
        )}
        {day?.workout?.workout && (
          <MyWorkoutNow
            key={day.workout.workout.id}
            workout={day.workout.workout}
            today={today}
          />
        )}
        {(missing.length > 0 || supplements.isError) && (
          <Card>
            <CardTitle>{t("home.buyAgain")}</CardTitle>
            {supplements.error && (
              <LoadError
                error={supplements.error}
                onRetry={() => void supplements.refetch()}
              />
            )}
            <BuyAgain supplements={missing} now={now} />
          </Card>
        )}
        <MyHealthNow today={today} />
      </div>
    </div>
  )
}

type DayChoiceProps = {
  days: DietDay[]
  day: DietDay
  onChoose: (id: string) => void
}

function DayChoice({ days, day, onChoose }: DayChoiceProps) {
  const { t } = useTranslation()

  return (
    <div className="mb-4 flex items-center justify-between gap-4 md:-mr-2.5 md:mb-5">
      <Segments
        aria-label={t("home.pickDay")}
        value={day.id}
        onValueChange={onChoose}
        className="min-w-0 [scrollbar-width:none] flex-nowrap overflow-x-auto"
      >
        {days.map(({ id, name }) => (
          <Segment
            key={id}
            value={id}
            className="shrink-0 px-3.5 whitespace-nowrap"
          >
            {name}
          </Segment>
        ))}
      </Segments>
      <Link
        {...onPage(editLink(day.id), "/me/days", "/")}
        className={cn(
          buttonVariants({ variant: "link", size: "sm" }),
          "max-md:hidden"
        )}
      >
        <PencilIcon className="size-3.75" />
        {t("common.edit")}
      </Link>
    </div>
  )
}

/** A day holds meals and a workout: without any of them, they come first. */
function FirstDay({ isReady }: { isReady: boolean }) {
  const { t } = useTranslation()

  return (
    <EmptyDay
      title={t("home.firstTitle")}
      text={t("home.firstText")}
      steps={
        isReady
          ? [
              {
                label: t("day.addTitle"),
                link: onPage(ADD_LINK, "/me/days", "/"),
              },
            ]
          : [
              {
                label: t("meal.addTitle"),
                link: onPage(ADD_LINK, "/me/meals", "/"),
              },
              {
                label: t("workout.addTitle"),
                link: onPage(ADD_LINK, "/me/workouts", "/"),
              },
            ]
      }
    />
  )
}

function DaySkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-5">
      <Skeleton className="h-11 w-2/3" />
      <Skeleton className="h-11 w-full" />
      {[0, 1, 2].map((index) => (
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </div>
  )
}

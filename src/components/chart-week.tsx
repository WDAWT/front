import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { useState, type KeyboardEvent } from "react"
import { useTranslation } from "react-i18next"

import { curveClassName } from "@/components/chart-mark"
import { bubbleClassName } from "@/components/chart-plot"
import { Button } from "@/components/ui/button"
import {
  colorsOf,
  nextStep,
  usualText,
  valueText,
  weekName,
  WEEK_KEY,
  type Chart,
  type ChartData,
} from "@/lib/chart"
import type { ChartSize } from "@/lib/chart-drawing"
import { formatNumber } from "@/lib/numbers"
import { cn } from "@/lib/utils"

type Week = NonNullable<ChartData["week"]>
type MuscleWeek = Week["muscles"][number]

type ChartWeekProps = {
  name: string
  chart: Pick<Chart, "goal" | "colors">
  data: ChartData
  week: Week
  size: ChartSize
  /** To the week before, or to the next one. */
  onMove: (weeks: -1 | 1) => void
}

/** The sets of one week, muscle by muscle: a capsule for each, and a line for the usual week. */
export function ChartWeek({
  name,
  chart,
  data,
  week,
  size,
  onMove,
}: ChartWeekProps) {
  const { t, i18n } = useTranslation()
  const { starts_on, has_earlier, muscles } = week
  const { goal } = chart
  const next = nextStep(starts_on, "week")
  const key = goal
    ? t("chart.weekGoal", { sets: valueText(goal, "sets", i18n) })
    : muscles.some(({ usual_sets }) => usual_sets !== null)
      ? usualText(data.period, i18n)
      : undefined

  return (
    <>
      <div
        className={cn(
          "mb-1.5 -ml-2.5 flex min-h-9 items-center max-md:flex-wrap",
          size === 6 && "flex-wrap"
        )}
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("chart.previousWeek")}
          disabled={!has_earlier}
          onClick={() => onMove(-1)}
          className={arrowClassName}
        >
          <ChevronLeftIcon />
        </Button>
        <b aria-live="polite" className="font-semibold">
          {weekName(starts_on, data.ends_on, i18n)}
        </b>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("chart.nextWeek")}
          disabled={next > data.ends_on}
          onClick={() => onMove(1)}
          className={arrowClassName}
        >
          <ChevronRightIcon />
        </Button>
        {key && (
          <span
            className={cn(
              "inline-flex items-center gap-2 text-hint leading-normal text-muted-foreground max-md:mb-1 max-md:ml-2.5 max-md:flex-[1_1_100%]",
              size === 6 ? "mb-0.5 ml-2.5 flex-[1_1_100%]" : "md:ml-auto"
            )}
          >
            <i className="h-3.5 w-0.5 shrink-0 rounded-[2px] bg-foreground" />
            {key}
          </span>
        )}
      </div>
      <Muscles
        name={name}
        muscles={muscles}
        goal={goal}
        color={colorsOf([{ key: WEEK_KEY }], chart.colors)[0]}
        size={size}
      />
    </>
  )
}

const arrowClassName =
  "size-9 disabled:opacity-35 [&_svg:not([class*='size-'])]:size-4.25"

type MusclesProps = {
  name: string
  muscles: MuscleWeek[]
  goal: number | null
  color: ReturnType<typeof colorsOf>[number]
  size: ChartSize
}

function Muscles({ name, muscles, goal, color, size }: MusclesProps) {
  const [picked, setPicked] = useState<string>()
  const half = Math.ceil(muscles.length / 2)
  const isMany = muscles.length > 6 && (size === 4 || size === 6)
  const isLarge = size === 1 || size === 2
  const most = Math.max(
    1,
    ...muscles.map(({ sets, usual_sets }) =>
      Math.max(sets, goal ?? usual_sets ?? 0)
    )
  )

  function move(event: KeyboardEvent) {
    const last = muscles.length - 1
    const index = muscles.findIndex(({ muscle }) => muscle === picked)
    const to = {
      ArrowUp: Math.max(index - 1, 0),
      ArrowDown: Math.min(index + 1, last),
      Home: 0,
      End: last,
    }[event.key]
    if (to === undefined) return
    event.preventDefault()
    setPicked(muscles[to]?.muscle)
  }

  return (
    <ul
      aria-label={name}
      // The arrow keys pick a muscle, like the pointer.
      tabIndex={0}
      onKeyDown={move}
      onBlur={() => setPicked(undefined)}
      onPointerLeave={({ pointerType }) =>
        pointerType === "mouse" && setPicked(undefined)
      }
      style={isMany ? { gridTemplateRows: `repeat(${half}, auto)` } : undefined}
      className={cn(
        "grid flex-1 grid-cols-[minmax(0,1fr)] content-around rounded-md",
        size === 3 ? "min-h-0" : "min-h-[calc(var(--plot)+14px)]",
        isMany && "grid-flow-col grid-cols-[repeat(2,minmax(0,1fr))]",
        isMany && (size === 6 ? "gap-x-6.5" : "gap-x-8.5")
      )}
    >
      {muscles.map((each, index) => (
        <MuscleRow
          key={each.muscle}
          {...each}
          mark={goal ?? each.usual_sets}
          most={most}
          isPicked={each.muscle === picked}
          onPick={() => setPicked(each.muscle)}
          layout={
            isLarge ? "large" : isMany && size === 6 ? "stacked" : "small"
          }
          color={color}
          isFar={isMany && index >= half}
        />
      ))}
    </ul>
  )
}

type MuscleRowProps = MuscleWeek & {
  /** Where the line is: the goal, or the usual week. */
  mark: number | null
  most: number
  isPicked: boolean
  onPick: () => void
  /** On a narrow card, the name is above its capsule. */
  layout: "small" | "large" | "stacked"
  color: MusclesProps["color"]
  /** In the second column: its bubble starts from the right. */
  isFar: boolean
}

function MuscleRow({
  muscle,
  sets,
  usual_sets,
  exercises,
  mark,
  most,
  isPicked,
  onPick,
  layout,
  color,
  isFar,
}: MuscleRowProps) {
  const { t, i18n } = useTranslation()
  const name = t(`muscle.${muscle}`)
  const isStacked = layout === "stacked"

  return (
    <li
      onPointerEnter={onPick}
      onPointerDown={onPick}
      className={cn(
        "relative -mx-2 grid items-center gap-2.5 rounded-photo px-2",
        {
          small:
            "min-h-7 grid-cols-[112px_minmax(0,1fr)_24px] text-sm leading-[1.3]",
          large: "min-h-8.5 grid-cols-[132px_minmax(0,1fr)_28px] leading-[1.3]",
          stacked:
            "min-h-8.25 grid-cols-[minmax(0,1fr)_auto] gap-x-2 gap-y-0.75 text-sm leading-[1.3]",
        }[layout],
        isPicked && "bg-muted"
      )}
    >
      <span>{name}</span>
      <span
        aria-hidden="true"
        className={cn(
          "relative rounded-full bg-pill-empty",
          {
            small: "h-2.5",
            large: "h-3",
            stacked: "col-span-full row-start-2 h-1.75",
          }[layout]
        )}
      >
        <i
          style={{ width: `${(sets / most) * 100}%` }}
          className={cn(
            "absolute inset-y-0 left-0 rounded-full bg-(--curve)",
            curveClassName[color]
          )}
        />
        {mark !== null && mark > 0 && (
          <i
            style={{ left: `${(mark / most) * 100}%` }}
            className={cn(
              "absolute -ml-px w-0.5 rounded-[2px] bg-foreground shadow-[0_0_0_1.5px_var(--card)]",
              isStacked ? "-inset-y-0.5" : "-inset-y-1"
            )}
          />
        )}
      </span>
      <b
        className={cn(
          "text-right tabular-nums",
          sets > 0 ? "font-strong" : "font-medium text-muted-foreground"
        )}
      >
        {sets}
      </b>
      {isPicked && (
        <div
          role="status"
          className={cn(
            bubbleClassName,
            "top-[calc(100%+6px)]",
            isFar ? "right-0" : "left-0"
          )}
        >
          <p className="text-hint leading-[1.4] whitespace-nowrap text-muted-foreground">
            {title()}
          </p>
          {exercises.map(({ name, sets }, index) => (
            <div
              // Two of them can have the same name.
              key={index}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center justify-items-start gap-2"
            >
              <b className="min-w-4.5 text-right">{sets}</b>
              <span className="max-w-full truncate text-muted-foreground">
                {name}
              </span>
            </div>
          ))}
        </div>
      )}
    </li>
  )

  function title() {
    const count = sets > 0 ? valueText(sets, "sets", i18n) : t("chart.noSets")
    if (usual_sets === null) {
      return t("chart.muscleSets", { muscle: name, sets: count })
    }
    return t("chart.muscleSetsUsual", {
      muscle: name,
      sets: count,
      usual: formatNumber(usual_sets, i18n.language, {
        maximumFractionDigits: 1,
      }),
    })
  }
}

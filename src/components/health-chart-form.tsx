import { useRef, useState, type RefObject } from "react"
import { flushSync } from "react-dom"
import { useTranslation } from "react-i18next"

import { isOutdated } from "@/api/client"
import {
  addHealthChart,
  editHealthChart,
  healthChartData,
  refreshMyHealthCharts,
} from "@/api/my-health-charts"
import {
  ChartFormFrame,
  Chips,
  ColorChoice,
  GoalChoice,
  Group,
  Looks,
  Option,
  OptionSegments,
  PeriodChoice,
  PickChip,
} from "@/components/chart-form-parts"
import type { ChartFormProps } from "@/components/chart-page"
import { ChartTemplates } from "@/components/chart-templates"
import { HealthChartCard } from "@/components/health-chart-card"
import { Segment, Segments } from "@/components/ui/segments"
import { showErrorToast, showToast } from "@/components/ui/toast"
import type { Color } from "@/lib/chart"
import { painted, withColors } from "@/lib/chart-form"
import { errorKey } from "@/lib/errors"
import {
  CURVE_NAMES,
  drawnHealth,
  FULL_NAMES,
  HEALTH_INDICATORS,
  healthSettingsOf,
  healthUnitOf,
  nameOfIndicators,
  type HealthChart,
  type HealthChartData,
  type HealthIndicator,
} from "@/lib/health-chart"
import {
  BLANK_HEALTH,
  canHaveHealthGoal,
  canStartAtZero,
  drawnHealthOf,
  HEALTH_TEMPLATES,
  healthChartOf,
  healthFieldsOfChart,
  healthFieldsOfTemplate,
  healthGoalError,
  healthQuestionOf,
  isFull,
  withHealthPicked,
  type HealthChartFields,
  type HealthQuestion,
  type HealthTemplate,
} from "@/lib/health-chart-form"
import { useDrawn } from "@/lib/use-drawn"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

type HealthChartFormProps = ChartFormProps<HealthChart>

/** The inside of a dialog. */
export function HealthChartForm({ chart, ...props }: HealthChartFormProps) {
  const { t, i18n } = useTranslation()
  const [template, setTemplate] = useState<HealthTemplate>()
  // As it was when the form opened: only what is changed counts.
  const [first, setFirst] = useState(
    () => chart && healthFieldsOfChart(chart, i18n.language)
  )

  if (!first) {
    return (
      <ChartTemplates
        templates={HEALTH_TEMPLATES.map((name) => ({
          name,
          label: t(
            name === "free" ? "chartForm.free" : `healthChartForm.${name}`
          ),
          hint: t(
            name === "free"
              ? "chartForm.free_hint"
              : `healthChartForm.${name}_hint`
          ),
          drawing: DRAWINGS[name],
        }))}
        last={template}
        onChoose={(template) => {
          setTemplate(template)
          setFirst(healthFieldsOfTemplate(template))
        }}
      />
    )
  }
  return (
    <SettingsForm
      chart={chart}
      first={first}
      onBack={chart ? undefined : () => setFirst(undefined)}
      {...props}
    />
  )
}

/** What each template looks like. */
const DRAWINGS: Record<HealthTemplate, string[]> = {
  weight: ["M4 8L12 11 20 10 28 18 36 20 44 26"],
  sleep: ["M4 12L14 6 24 13 34 5 44 9", "M4 29L14 24 24 31 34 23 44 26"],
  both: ["M4 5L14 7 24 8 34 12 44 14", "M4 30L14 24 24 28 34 22 44 24"],
  tension: ["M4 18L14 8 24 14 34 5 44 12", "M4 28L14 20 24 25 34 17 44 22"],
  scores: [
    "M4 10L14 7 24 9 34 5 44 6",
    "M4 20L14 16 24 21 34 15 44 18",
    "M4 30L14 27 24 30 34 26 44 28",
  ],
  free: ["M24 9V25M16 17H32"],
}

type SettingsFormProps = HealthChartFormProps & {
  first: HealthChartFields
  /** To the templates. */
  onBack?: () => void
}

function SettingsForm({
  chart,
  first,
  period,
  onBack,
  onChange,
  onClose,
  onSaved,
}: SettingsFormProps) {
  const { t, i18n } = useTranslation()
  const [fields, setFields] = useState(first)
  const [isTried, setIsTried] = useState(false)
  const [isPending, setIsPending] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const isShown = useIsShown()
  const hasChanges = fields !== first
  useUnsaved(hasChanges, onChange)

  const { drawn, answer } = useDrawn<HealthQuestion, HealthChartData>({
    questionOf: () => healthQuestionOf(fields),
    saved: chart?.data,
    optionsOf: (question) =>
      healthChartData(
        question &&
          healthSettingsOf({ ...drawnHealthOf(BLANK_HEALTH), ...question }),
        period
      ),
  })

  /** Every curve keeps the colour that it has now. */
  function change(changes: Partial<HealthChartFields>) {
    setFields({
      ...fields,
      colors: withColors(fields.colors, linesOf(fields.indicators)),
      ...changes,
    })
  }

  // The other step has its own fields: going back takes these away.
  const [isAsking, setIsAsking] = useState(false)
  function goBack() {
    if (hasChanges) setIsAsking(true)
    else onBack?.()
  }

  const goal = useRef<HTMLInputElement>(null)
  const badGoal = canHaveHealthGoal(fields)
    ? healthGoalError(fields)
    : undefined

  async function submit() {
    if (isPending) return
    if (badGoal) {
      flushSync(() => {
        setIsTried(true)
        setHasMore(true)
      })
      goal.current?.focus()
      return
    }
    setIsPending(true)
    try {
      const body = healthChartOf({
        ...fields,
        colors: withColors(fields.colors, linesOf(fields.indicators)),
      })
      let id = chart?.id
      if (!id) id = (await addHealthChart(body)).id
      else if (hasChanges) await editHealthChart(id, body)
      await refreshMyHealthCharts()
      showToast(t(chart ? "common.saved" : "chart.added"))
      if (isShown.current) {
        onChange(false)
        onSaved(id)
      }
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      // Another tab may have deleted it.
      if (isOutdated(error)) await refreshMyHealthCharts()
      // Once it is saved, a click while the form closes must not add another one.
      setIsPending(false)
    }
  }

  const shown = { ...drawnHealthOf(fields), ...drawn?.question }
  return (
    <ChartFormFrame
      isNew={!chart}
      isPending={isPending}
      onSubmit={() => void submit()}
      onBack={onBack && goBack}
      onClose={onClose}
      isAsking={isAsking}
      onStay={() => setIsAsking(false)}
      onLeave={onBack}
      choices={<Choices fields={fields} onChange={change} />}
      hasMore={hasMore}
      onHasMore={setHasMore}
      moreChoices={
        <MoreChoices
          fields={fields}
          onChange={change}
          goal={goal}
          goalError={isTried && badGoal ? t(badGoal) : undefined}
        />
      }
      name={{
        value: fields.name,
        placeholder: nameOfIndicators(fields.indicators, i18n),
      }}
      onName={(name) => change({ name })}
      error={answer.error}
      onRetry={() => void answer.refetch()}
      preview={
        drawn && (
          <HealthChartCard chart={shown} data={drawn.data} size="preview" />
        )
      }
      colors={
        drawn && (
          <Colors
            chart={shown}
            data={drawn.data}
            onChange={(colors) => setFields({ ...fields, colors })}
          />
        )
      }
    />
  )
}

/** The key of the colour of each curve. */
const linesOf = (indicators: HealthIndicator[]) =>
  indicators.map((indicator) => ({ key: indicator }))

type ChoicesProps = {
  fields: HealthChartFields
  onChange: (changes: Partial<HealthChartFields>) => void
}

/** What is compared, how it is drawn, and the period. */
function Choices({ fields, onChange }: ChoicesProps) {
  const { t } = useTranslation()
  const { indicators, form, period } = fields

  return (
    <>
      <Group
        label={t("chartForm.compared")}
        more={t("healthChartForm.upToSix")}
        name={t("chartForm.indicators")}
        hint={t(hintOf(indicators))}
      >
        <Chips>
          {HEALTH_INDICATORS.map((name) => {
            const isOn = indicators.includes(name)
            return (
              <PickChip
                key={name}
                isOn={isOn}
                isDisabled={!isOn && isFull(indicators)}
                onPick={() => onChange(withHealthPicked(fields, name))}
              >
                {t(FULL_NAMES[name])}
              </PickChip>
            )
          })}
        </Chips>
      </Group>
      <Group label={t("chartForm.display")}>
        <Segments
          aria-label={t("chartForm.display")}
          value={form}
          onValueChange={(form) => form && onChange({ form })}
        >
          {(["line", "bar"] as const).map((form) => (
            <Segment key={form} value={form}>
              {t(`chartForm.${form}`)}
            </Segment>
          ))}
        </Segments>
      </Group>
      <PeriodChoice
        value={period}
        onChange={(period) => onChange({ period })}
      />
    </>
  )
}

function hintOf(indicators: HealthIndicator[]) {
  if (isFull(indicators)) return "healthChartForm.fullHint" as const
  if (indicators.length > 1) return "healthChartForm.severalHint" as const
  const [name] = indicators
  return name === "weight" || name === "sleep_duration"
    ? (`healthChartForm.${name}_only` as const)
    : (`health.${name}_ends` as const)
}

const STEPS = {
  entry: "healthChartForm.byEntry",
  week: "chartForm.byWeek",
  month: "chartForm.byMonth",
} as const

const GOAL_UNITS = {
  kilograms: "task.weightUnit",
  minutes: "health.hoursUnit",
  score: "healthChartForm.goalScore",
} as const

type MoreChoicesProps = ChoicesProps & {
  goal: RefObject<HTMLInputElement | null>
  goalError?: string
}

/** « Plus d'options » */
function MoreChoices({ fields, onChange, goal, goalError }: MoreChoicesProps) {
  const { t } = useTranslation()
  const { unit, form, indicators } = fields
  // The API does the same when nothing is chosen.
  const by = fields.by ?? (form === "bar" ? "week" : "entry")
  const [first, ...others] = indicators
  const looks = (["points", "trend", "zero"] as const).filter((name) =>
    name === "zero" ? canStartAtZero(fields) : form === "line"
  )

  return (
    <>
      <Option label={t("chartForm.values")}>
        <OptionSegments
          aria-label={t("chartForm.values")}
          value={unit}
          onValueChange={(unit) => onChange({ unit })}
          options={(["real", "percent"] as const).map((unit) => ({
            value: unit,
            name: t(`chartForm.${unit}`),
          }))}
        />
      </Option>
      <Option label={t("chartForm.onePointPer")}>
        <OptionSegments
          aria-label={t("chartForm.onePointPer")}
          value={by}
          onValueChange={(by) => onChange({ by })}
          options={(["entry", "week", "month"] as const).map((by) => ({
            value: by,
            name: t(STEPS[by]),
          }))}
        />
      </Option>
      <p className="-mt-2 text-hint text-muted-foreground">
        {t("healthChartForm.averages")}
      </p>
      {canHaveHealthGoal(fields) && (
        <GoalChoice
          ref={goal}
          unit={t(GOAL_UNITS[healthUnitOf(first)])}
          hint={
            others.length > 0
              ? t("healthChartForm.goalFor", { name: t(CURVE_NAMES[first]) })
              : undefined
          }
          error={goalError}
          value={fields.goal}
          onChange={(goal) => onChange({ goal })}
        />
      )}
      <Looks
        looks={looks.map((name) => ({
          name,
          label: t(`chartForm.${name}`),
          hint: t(
            name === "points"
              ? "healthChartForm.points_hint"
              : `chartForm.${name}_hint`
          ),
          isOn: fields[name],
        }))}
        onChange={(name, isOn) => onChange({ [name]: isOn })}
      />
    </>
  )
}

type ColorsProps = {
  chart: Omit<HealthChart, "id" | "data">
  data: HealthChartData
  onChange: (colors: HealthChart["colors"]) => void
}

function Colors({ chart, data, onChange }: ColorsProps) {
  const { t } = useTranslation()

  return (
    <ColorChoice
      lines={drawnHealth(data.curves, chart.colors).map(
        ({ curve: { indicator }, color, mark }) => {
          const name = t(CURVE_NAMES[indicator])
          return {
            key: indicator,
            name,
            label: t("chartForm.colorOf", { name }),
            color,
            mark: chart.form === "bar" ? 1 : mark,
          }
        }
      )}
      onChange={(key, color: Color) =>
        onChange(painted(chart.colors, linesOf(chart.indicators), key, color))
      }
    />
  )
}

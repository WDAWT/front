import { useRef, useState, type RefObject } from "react"
import { flushSync } from "react-dom"
import { useTranslation } from "react-i18next"

import { isOutdated } from "@/api/client"
import {
  addChart,
  chartData,
  editChart,
  refreshMyCharts,
} from "@/api/my-charts"
import { useMyExercises } from "@/api/my-exercises"
import { ChartCard } from "@/components/chart-card"
import {
  ChartFormFrame,
  Chips,
  ColorChoice,
  EveryChip,
  GoalChoice,
  Group,
  Looks,
  Option,
  OptionSegments,
  PeriodChoice,
  PickChip,
} from "@/components/chart-form-parts"
import type { ChartFormProps as SharedFormProps } from "@/components/chart-page"
import { ChartSearch } from "@/components/chart-search"
import { ChartTemplates } from "@/components/chart-templates"
import { Segment, Segments } from "@/components/ui/segments"
import { showErrorToast, showToast } from "@/components/ui/toast"
import {
  addsUp,
  curveName,
  dataWithNames,
  exercisesOf,
  INDICATORS,
  nameOfSettings,
  settingsOf,
  unitOf,
  WEEK_KEY,
  type Chart,
  type ChartData,
  type Color,
} from "@/lib/chart"
import {
  BLANK,
  canHaveGoal,
  chartOf,
  drawnOf,
  fieldsOfChart,
  fieldsOfTemplate,
  goalError,
  needsChoice,
  painted,
  questionOf,
  TEMPLATES,
  toggled,
  withColors,
  withPicked,
  withoutGone,
  type ChartFields,
  type Question,
  type Template,
} from "@/lib/chart-form"
import { errorKey } from "@/lib/errors"
import { withMuscles } from "@/lib/exercise"
import { liftName } from "@/lib/log"
import { useDrawn } from "@/lib/use-drawn"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

type ChartFormProps = SharedFormProps<Chart>

/** The inside of a dialog. */
export function ChartForm({ chart, ...props }: ChartFormProps) {
  const { t, i18n } = useTranslation()
  const exercises = useMyExercises()
  const [template, setTemplate] = useState<Template>()
  // As it was when the form opened: only what is changed counts.
  const [first, setFirst] = useState(
    () => chart && fieldsOfChart(chart, i18n.language)
  )

  if (!first) {
    return (
      <ChartTemplates
        templates={TEMPLATES.map((name) => ({
          name,
          label: t(`chartForm.${name}`),
          hint: t(`chartForm.${name}_hint`),
          drawing: DRAWINGS[name],
          isBold: name === "volume" || name === "often",
        }))}
        last={template}
        isWaiting={exercises.isLoading}
        onChoose={(template) => {
          setTemplate(template)
          setFirst(fieldsOfTemplate(template, exercises.data ?? []))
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
const DRAWINGS: Record<Template, string[]> = {
  methods: [
    "M4 14L16 11 28 9 44 4",
    "M4 23L16 21 28 20 44 16",
    "M4 30L16 30 28 27 44 26",
  ],
  compare: [
    "M4 30L18 24 30 20 44 8",
    "M4 30L18 27 30 23 44 18",
    "M4 30L18 29 30 27 44 25",
  ],
  two: ["M4 13L16 10 30 8 44 3", "M4 24L16 30 30 23 44 29"],
  volume: ["M6 7H40M6 17H26M6 27H33"],
  often: ["M7 30V22M16 30V14M25 30V22M34 30V14M43 30V6"],
  free: ["M24 9V25M16 17H32"],
}

const settingsOfQuestion = (question: Question) =>
  settingsOf({ ...drawnOf(BLANK), ...question })

type SettingsFormProps = Omit<ChartFormProps, "chart"> & {
  chart?: Chart
  first: ChartFields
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

  const { drawn, answer, answerTo } = useDrawn<Question, ChartData>({
    questionOf: (last) => questionOf(withoutGone(fields, last)),
    saved: chart?.data,
    optionsOf: (question) =>
      chartData(question && settingsOfQuestion(question), period),
  })
  const data = drawn?.data
  const choices = withoutGone(fields, data)
  const curves = data?.curves ?? []
  // Those that can be read here: the search, what is chosen, and the curves of a muscle.
  const { data: mine = [] } = useMyExercises()
  const all = [...mine, ...fields.exercises, ...(data ? exercisesOf(data) : [])]

  /** Every curve keeps the colour that it has now. */
  function change(changes: Partial<ChartFields>) {
    setFields({
      ...choices,
      colors: withColors(fields.colors, curves),
      ...changes,
    })
  }

  // The other step has its own fields: going back takes these away.
  const [isAsking, setIsAsking] = useState(false)
  function goBack() {
    if (hasChanges) setIsAsking(true)
    else onBack?.()
  }

  const search = useRef<HTMLInputElement>(null)
  const goal = useRef<HTMLInputElement>(null)
  const isMissing = needsChoice(fields)
  const badGoal = canHaveGoal(fields, data?.form)
    ? goalError(fields)
    : undefined

  async function submit() {
    if (isPending) return
    if (isMissing || badGoal) {
      flushSync(() => {
        setIsTried(true)
        if (badGoal) setHasMore(true)
      })
      ;(isMissing ? search : goal).current?.focus()
      return
    }
    setIsPending(true)
    try {
      // The last answer may be about other exercises, which had other methods.
      const last = await answerTo(questionOf(choices))
      const body = chartOf({
        ...withoutGone(fields, last),
        colors: withColors(fields.colors, last.curves),
      })
      let id = chart?.id
      if (!id) id = (await addChart(body)).id
      else if (hasChanges) await editChart(id, body)
      await refreshMyCharts()
      showToast(t(chart ? "common.saved" : "chart.added"))
      if (isShown.current) {
        onChange(false)
        onSaved(id)
      }
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      // Another tab may have deleted it, or one of its exercises.
      if (isOutdated(error)) await refreshMyCharts()
      // Once it is saved, a click while the form closes must not add another one.
      setIsPending(false)
    }
  }

  const settings = { ...drawnOf(fields), ...drawn?.question }
  const shown = {
    ...settings,
    exercises: withMuscles(settings.exercises, all, i18n),
  }
  const named = data && dataWithNames(data, all, i18n)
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
      choices={
        <>
          <ChartSearch
            ref={search}
            fields={fields}
            onChange={({ exercises, muscles, split }) =>
              change({ exercises, muscles, split })
            }
            error={isTried && isMissing ? t("chartForm.missing") : undefined}
            hint={
              isMissing || fields.exercises.length + fields.muscles.length > 0
                ? undefined
                : t(
                    fields.indicators.includes("workouts")
                      ? "chartForm.allWorkouts"
                      : "chartForm.allMuscles"
                  )
            }
          />
          <Choices fields={choices} data={data} onChange={change} />
        </>
      }
      hasMore={hasMore}
      onHasMore={setHasMore}
      moreChoices={
        <MoreChoices
          fields={choices}
          data={data}
          onChange={change}
          goal={goal}
          goalError={isTried && badGoal ? t(badGoal) : undefined}
        />
      }
      name={{
        value: fields.name,
        placeholder: nameOfSettings(shown, data?.form, i18n),
      }}
      onName={(name) => change({ name })}
      error={answer.error}
      onRetry={() => void answer.refetch()}
      preview={
        named && (
          <ChartCard
            chart={shown}
            data={named}
            period={period}
            size="preview"
          />
        )
      }
      colors={
        named && (
          <Colors
            chart={shown}
            data={named}
            onChange={(colors) => setFields({ ...choices, colors })}
          />
        )
      }
    />
  )
}

type ChoicesProps = {
  fields: ChartFields
  /** What the API made of them: nothing before its first answer. */
  data?: ChartData
  onChange: (changes: Partial<ChartFields>) => void
}

/** The methods, what is compared, how it is drawn, and the period. */
function Choices({ fields, data, onChange }: ChoicesProps) {
  const { t, i18n } = useTranslation()
  const { methods, indicators, period } = fields
  const [first, second] = indicators
  const used = data?.methods ?? []
  const forms = data?.forms ?? []

  return (
    <>
      {used.length > 1 && (
        <Group label={t("chartForm.whichMethods")}>
          <Chips>
            <EveryChip
              isOn={methods.length === 0}
              onPick={() => onChange({ methods: [] })}
            />
            {used.map((method) => (
              <PickChip
                key={method}
                isOn={methods.includes(method)}
                onPick={() =>
                  onChange({ methods: toggled(methods, method, used) })
                }
              >
                {liftName(method, i18n)}
              </PickChip>
            ))}
          </Chips>
        </Group>
      )}
      <Group
        label={t("chartForm.compared")}
        more={t("chartForm.oneOrTwo")}
        name={t("chartForm.indicators")}
        hint={t(second ? "chartForm.bothHint" : `chart.${first}_hint`)}
      >
        <Chips>
          {INDICATORS.map((name) => (
            <PickChip
              key={name}
              isOn={indicators.includes(name)}
              onPick={() => onChange(withPicked(fields, name))}
            >
              {t(`chart.${name}`)}
            </PickChip>
          ))}
        </Chips>
      </Group>
      <Group label={t("chartForm.display")}>
        <Segments
          aria-label={t("chartForm.display")}
          value={settledOf(fields.form, forms, data?.form)}
          onValueChange={(form) => onChange({ form })}
        >
          {forms.map((form) => (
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

/** What is chosen, as long as it is still offered. Otherwise, what the API chose. */
const settledOf = <Value extends string>(
  own: Value | null,
  offered: Value[],
  settled: Value | undefined
): Value | null =>
  own !== null && offered.includes(own) ? own : (settled ?? null)

const STEPS = {
  session: "chartForm.bySession",
  week: "chartForm.byWeek",
  month: "chartForm.byMonth",
} as const

const SPLITS = {
  method: "chartForm.splitMethod",
  exercise: "chartForm.splitExercise",
  muscle: "chartForm.splitMuscle",
  workout: "chartForm.splitWorkout",
  all: "chartForm.splitAll",
} as const

const GOAL_UNITS = {
  kilograms: "task.weightUnit",
  reps: "chartForm.goalReps",
  sets: "chartForm.goalSets",
  workouts: "chartForm.goalWorkouts",
} as const

type MoreChoicesProps = ChoicesProps & {
  goal: RefObject<HTMLInputElement | null>
  goalError?: string
}

/** « Plus d'options » */
function MoreChoices({
  fields,
  data,
  onChange,
  goal,
  goalError,
}: MoreChoicesProps) {
  const { t } = useTranslation()
  const { workouts, indicators } = fields
  const names = data?.workouts ?? []
  const splits = data?.splits ?? []
  const split = settledOf(fields.split, splits, data?.split)
  const isWeek = data?.form === "week"
  const unit = unitOf(indicators[0])

  return (
    <>
      {!isWeek && (
        <>
          <Option label={t("chartForm.values")}>
            <OptionSegments
              aria-label={t("chartForm.values")}
              value={fields.unit}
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
              value={fields.by ?? data?.by ?? null}
              onValueChange={(by) => onChange({ by })}
              options={(["session", "week", "month"] as const).map((by) => ({
                value: by,
                name: t(STEPS[by]),
              }))}
            />
          </Option>
          <Option label={t("chartForm.oneCurvePer")}>
            <OptionSegments
              aria-label={t("chartForm.oneCurvePer")}
              value={split}
              onValueChange={(split) => onChange({ split })}
              options={splits.map((split) => ({
                value: split,
                name: t(SPLITS[split]),
              }))}
            />
          </Option>
          {split !== null && split !== "method" && !addsUp(indicators) && (
            <p className="-mt-2 text-hint text-muted-foreground">
              {t("chartForm.heaviestMethod")}
            </p>
          )}
        </>
      )}
      <Group
        label={t("chartForm.onlyWorkouts")}
        name={t("chartForm.whichWorkouts")}
      >
        <Chips>
          <EveryChip
            isOn={workouts.length === 0}
            onPick={() => onChange({ workouts: [] })}
          />
          {names.map(({ name, is_deleted }) => (
            <PickChip
              key={name}
              isOn={workouts.includes(name)}
              onPick={() =>
                onChange({
                  workouts: toggled(
                    workouts,
                    name,
                    names.map(({ name }) => name)
                  ),
                })
              }
            >
              {is_deleted ? t("chartForm.deletedWorkout", { name }) : name}
            </PickChip>
          ))}
        </Chips>
      </Group>
      {canHaveGoal(fields, data?.form) && (
        <GoalChoice
          ref={goal}
          unit={
            unit === "percent"
              ? t("chart.percent", { value: "" }).trim()
              : t(GOAL_UNITS[unit])
          }
          error={goalError}
          value={fields.goal}
          onChange={(goal) => onChange({ goal })}
        />
      )}
      {!isWeek && (
        <Looks
          looks={(["points", "trend", "zero"] as const).map((name) => ({
            name,
            label: t(`chartForm.${name}`),
            hint: t(`chartForm.${name}_hint`),
            isOn: fields[name],
          }))}
          onChange={(name, isOn) => onChange({ [name]: isOn })}
        />
      )}
    </>
  )
}

type ColorsProps = {
  chart: Omit<Chart, "id" | "data">
  data: ChartData
  onChange: (colors: Chart["colors"]) => void
}

/** One line for each curve, or a single one for the bars of a week. */
function Colors({ chart, data, onChange }: ColorsProps) {
  const { t, i18n } = useTranslation()
  const lines =
    data.form === "week"
      ? [
          {
            key: WEEK_KEY,
            name: t("chartForm.bar"),
            label: t("chartForm.colorOfBars"),
          },
        ]
      : data.curves.map((curve) => {
          const name = curveName(curve, chart, data, i18n)
          return {
            key: curve.key,
            name,
            label: t("chartForm.colorOf", { name }),
          }
        })
  const colors = withColors(chart.colors, lines)

  return (
    <ColorChoice
      lines={lines.map((line, index) => ({
        ...line,
        color: colors[line.key] as Color,
        mark: data.form === "line" ? ((index + 1) as Color) : 1,
      }))}
      onChange={(key, color) =>
        onChange(painted(chart.colors, lines, key, color))
      }
    />
  )
}

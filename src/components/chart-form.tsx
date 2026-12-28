import { SlidersHorizontalIcon } from "lucide-react"
import {
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from "react"
import { flushSync } from "react-dom"
import { useTranslation } from "react-i18next"

import { isOutdated } from "@/api/client"
import {
  addChart,
  editChart,
  loadChartData,
  refreshMyCharts,
  useChartData,
} from "@/api/my-charts"
import { useMyExercises } from "@/api/my-exercises"
import { ChartCard } from "@/components/chart-card"
import { ChartMark, curveClassName } from "@/components/chart-mark"
import { ChartSearch } from "@/components/chart-search"
import { ChartTemplates } from "@/components/chart-templates"
import { LeaveQuestion } from "@/components/leave-question"
import { LoadError } from "@/components/load-error"
import { Button } from "@/components/ui/button"
import { DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { ErrorText, Field } from "@/components/ui/field"
import { Input, UnitInput } from "@/components/ui/input"
import { Segment, Segments } from "@/components/ui/segments"
import { Skeleton } from "@/components/ui/skeleton"
import { Swatch, Swatches } from "@/components/ui/swatches"
import { Switch } from "@/components/ui/switch"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { Toggle } from "@/components/ui/toggle"
import {
  addsUp,
  CHART_COLORS,
  curveName,
  dataWithNames,
  exercisesOf,
  INDICATORS,
  nameOfSettings,
  PERIODS,
  settingsOf,
  unitOf,
  WEEK_KEY,
  type Chart,
  type ChartData,
  type Color,
  type Period,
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
import { useDebounced } from "@/lib/use-debounced"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

type ChartFormProps = {
  /** The one to set up. Without it, a new one starts from a template. */
  chart?: Chart
  /** The one of the page. */
  period: Period
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
  onSaved: (id: string) => void
}

/** The inside of a dialog. */
export function ChartForm({ chart, ...props }: ChartFormProps) {
  const { i18n } = useTranslation()
  const exercises = useMyExercises()
  const [template, setTemplate] = useState<Template>()
  // As it was when the form opened: only what is changed counts.
  const [first, setFirst] = useState(
    () => chart && fieldsOfChart(chart, i18n.language)
  )

  if (!first) {
    return (
      <ChartTemplates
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

/** The API draws what is chosen, a moment after the last change. */
const PAUSE = 300

/** An answer, with the choices that it answers. */
type Drawn = { question: Question; data: ChartData }

/** Until the next answer, the last drawing stays, with the choices that it answers. */
function useDrawn(fields: ChartFields, period: Period, saved?: ChartData) {
  const [first] = useState(() => JSON.stringify(questionOf(fields)))
  const [drawn, setDrawn] = useState<Drawn | undefined>(
    saved && { question: questionOf(fields), data: saved }
  )
  const choices = withoutGone(fields, drawn?.data)
  const asked = useDebounced(JSON.stringify(questionOf(choices)), PAUSE)
  const question = JSON.parse(asked) as Question

  // The page already has the answer to the first one.
  const known = asked === first ? saved : undefined
  const answer = useChartData(
    known ? undefined : settingsOfQuestion(question),
    period
  )

  /** Now, without waiting for the pause. */
  async function answerTo(fields: ChartFields): Promise<ChartData> {
    const question = questionOf(fields)
    const isDrawn = JSON.stringify(question) === JSON.stringify(drawn?.question)
    return drawn && isDrawn
      ? drawn.data
      : await loadChartData(settingsOfQuestion(question), period)
  }

  const data = known ?? (answer.isPlaceholderData ? undefined : answer.data)
  if (data && data !== drawn?.data) setDrawn({ question, data })
  return { drawn, choices, answer, answerTo }
}

const settingsOfQuestion = (question: Question) =>
  settingsOf({ ...drawnOf(BLANK), ...question })

type SettingsFormProps = Omit<ChartFormProps, "chart"> & {
  chart?: Chart
  first: ChartFields
  /** To the templates. */
  onBack?: () => void
}

/** The choices on the left, and what they draw on the right: at the top of a phone. */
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

  const { drawn, choices, answer, answerTo } = useDrawn(
    fields,
    period,
    chart?.data
  )
  const data = drawn?.data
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

  async function submit(event: FormEvent) {
    event.preventDefault()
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
      const last = await answerTo(choices)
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
    <form
      noValidate
      onSubmit={(event) => void submit(event)}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader
        back={
          onBack && {
            label: t("chartForm.backToTemplates"),
            onClick: goBack,
            hasCross: true,
          }
        }
      >
        {t(chart ? "chartForm.editTitle" : "chart.add")}
      </DialogHeader>
      <div className="mt-1.5 flex min-h-0 flex-1 flex-col overflow-y-auto border-t md:mt-3.5 md:grid md:grid-cols-2 md:overflow-hidden">
        <fieldset disabled={isPending} className="contents">
          <div className="grid min-w-0 content-start gap-5.5 px-4.5 pt-5 pb-5.5 max-md:order-2 md:gap-6 md:overflow-y-auto md:pr-6 md:pb-6.5 md:pl-7">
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
            <Button
              variant="link"
              size="sm"
              aria-expanded={hasMore}
              onClick={() => setHasMore(!hasMore)}
              className="-my-2 -ml-2.5 justify-self-start [&_svg]:size-3.75"
            >
              <SlidersHorizontalIcon />
              {t(hasMore ? "chartForm.fewerOptions" : "chartForm.moreOptions")}
            </Button>
            {hasMore && (
              <MoreChoices
                fields={choices}
                data={data}
                onChange={change}
                goal={goal}
                goalError={isTried && badGoal ? t(badGoal) : undefined}
              />
            )}
          </div>
          <div className="[--card:var(--card-of-page)] max-md:contents md:grid md:min-w-0 md:content-start md:gap-5 md:overflow-y-auto md:border-l md:bg-background md:pt-5 md:pr-7 md:pb-6.5 md:pl-6">
            <div className="max-md:order-1 max-md:px-4.5 max-md:pt-4.5 max-md:[--card:var(--popover)]">
              <Field label={t("chartForm.name")} isOptional>
                <Input
                  maxLength={100}
                  autoComplete="off"
                  placeholder={nameOfSettings(shown, data?.form, i18n)}
                  value={fields.name ?? ""}
                  onValueChange={(name) => change({ name })}
                />
              </Field>
            </div>
            <div className="min-w-0 max-md:-order-1 max-md:border-b max-md:bg-background max-md:px-4.5 max-md:py-3.5">
              {answer.error && (
                <LoadError
                  error={answer.error}
                  onRetry={() => void answer.refetch()}
                  className="mb-3"
                />
              )}
              {named ? (
                <ChartCard
                  chart={shown}
                  data={named}
                  period={period}
                  size="preview"
                />
              ) : (
                !answer.error && <Skeleton className="h-85" />
              )}
            </div>
            {named && (
              <Colors
                chart={shown}
                data={named}
                onChange={(colors) => setFields({ ...choices, colors })}
              />
            )}
          </div>
        </fieldset>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" isPending={isPending}>
          {t(chart ? "common.save" : "chartForm.submitAdd")}
        </Button>
      </DialogFooter>
      <LeaveQuestion
        question={
          isAsking
            ? { stay: () => setIsAsking(false), leave: () => onBack?.() }
            : undefined
        }
      />
    </form>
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
      <Group label={t("chartForm.period")}>
        <Chips>
          <PickChip
            isOn={period === null}
            onPick={() => onChange({ period: null })}
          >
            {t("chartForm.periodOfPage")}
          </PickChip>
          {PERIODS.map((name) => (
            <PickChip
              key={name}
              isOn={period === name}
              onPick={() => onChange({ period: name })}
            >
              {t(`chart.${name}`)}
            </PickChip>
          ))}
        </Chips>
      </Group>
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
  const id = useId()
  const { workouts, indicators } = fields
  const names = data?.workouts ?? []
  const splits = data?.splits ?? []
  const split = settledOf(fields.split, splits, data?.split)
  const isWeek = data?.form === "week"
  const unit = unitOf(indicators[0])

  return (
    <div className="grid gap-4 border-t pt-4.5">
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
        <div className="grid gap-1.75">
          <div className={optionClassName}>
            <label htmlFor={`${id}-goal`} className={labelClassName}>
              {t("chartForm.goal")}{" "}
              <span className="font-normal text-muted-foreground">
                {t("common.optional")}
              </span>
            </label>
            <div className="w-31 shrink-0">
              <UnitInput
                ref={goal}
                id={`${id}-goal`}
                unit={
                  unit === "percent"
                    ? t("chart.percent", { value: "" }).trim()
                    : t(GOAL_UNITS[unit])
                }
                inputMode="decimal"
                autoComplete="off"
                maxLength={12}
                placeholder="–"
                aria-invalid={goalError !== undefined}
                aria-describedby={goalError && `${id}-error`}
                value={fields.goal}
                onValueChange={(goal) => onChange({ goal })}
                className="pr-14.5 text-right tabular-nums"
              />
            </div>
          </div>
          {goalError && <ErrorText id={`${id}-error`}>{goalError}</ErrorText>}
        </div>
      )}
      {!isWeek &&
        (["points", "trend", "zero"] as const).map((name) => (
          <div key={name} className={optionClassName}>
            <span>
              <span id={`${id}-${name}`} className={labelClassName}>
                {t(`chartForm.${name}`)}
              </span>
              <span
                id={`${id}-${name}-hint`}
                className="block text-hint text-muted-foreground"
              >
                {t(`chartForm.${name}_hint`)}
              </span>
            </span>
            <Switch
              aria-labelledby={`${id}-${name}`}
              aria-describedby={`${id}-${name}-hint`}
              checked={fields[name]}
              onCheckedChange={(isOn) => onChange({ [name]: isOn })}
            />
          </div>
        ))}
    </div>
  )
}

const labelClassName = "text-sm font-semibold"

const optionClassName =
  "flex min-h-11 items-center justify-between gap-x-4 gap-y-2 max-md:flex-wrap max-md:*:first:min-w-0 max-md:*:first:flex-1"

/** A choice beside its name. On a phone, it is under it. */
function Option({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={optionClassName}>
      <span aria-hidden="true" className={labelClassName}>
        {label}
      </span>
      {children}
    </div>
  )
}

type OptionSegmentsProps<Value extends string> = {
  "aria-label": string
  value: Value | null
  onValueChange: (value: Value) => void
  options: { value: Value; name: string }[]
}

function OptionSegments<Value extends string>({
  options,
  onValueChange,
  ...props
}: OptionSegmentsProps<Value>) {
  return (
    <Segments
      onValueChange={(value) => value !== null && onValueChange(value)}
      className="shrink-0 max-md:flex-[1_1_100%]"
      {...props}
    >
      {options.map(({ value, name }) => (
        <Segment
          key={value}
          value={value}
          className="min-w-0 max-md:flex-1 max-md:px-1.5 md:px-2.75"
        >
          {name}
        </Segment>
      ))}
    </Segments>
  )
}

type GroupProps = {
  label: string
  /** After it, in grey. */
  more?: string
  /** For a screen reader, when the label is a sentence. */
  name?: string
  hint?: string
  children: ReactNode
}

function Group({ label, more, name = label, hint, children }: GroupProps) {
  return (
    <div role="group" aria-label={name} className="grid min-w-0 gap-2.5">
      <span aria-hidden="true" className={labelClassName}>
        {label}
        {more && (
          <>
            {" "}
            <span className="font-normal text-muted-foreground">{more}</span>
          </>
        )}
      </span>
      {children}
      {hint && <p className="text-hint text-muted-foreground">{hint}</p>}
    </div>
  )
}

const Chips = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap gap-2">{children}</div>
)

type PickChipProps = {
  isOn: boolean
  onPick: () => void
  children: string
}

const PickChip = ({ isOn, onPick, children }: PickChipProps) => (
  <Toggle variant="chip" pressed={isOn} onPressedChange={onPick}>
    {children}
  </Toggle>
)

/** Choosing none of them is the same as choosing them all. */
function EveryChip(props: Omit<PickChipProps, "children">) {
  const { t } = useTranslation()
  return <PickChip {...props}>{t("chartForm.every")}</PickChip>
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
  if (lines.length === 0) return null

  return (
    <div className="grid min-w-0 gap-2.5 max-md:order-3 max-md:px-4.5 max-md:pb-5.5">
      <span className={labelClassName}>{t("chartForm.colors")}</span>
      <div className="rounded-card border bg-card">
        {lines.map(({ key, name, label }, index) => {
          const color = colors[key] as Color
          return (
            <div
              key={key}
              className="flex min-h-12 flex-wrap items-center gap-x-2.5 border-t py-0.5 pr-2 pl-3.5 leading-[1.35] first:border-t-0"
            >
              <span className="w-3 shrink-0">
                <ChartMark
                  mark={data.form === "line" ? ((index + 1) as Color) : 1}
                  color={color}
                />
              </span>
              {/* Without room for both, the colours go under it. */}
              <span className="min-w-0 flex-[1_1_7rem] wrap-anywhere">
                {name}
              </span>
              <Swatches
                className="ml-auto"
                aria-label={label}
                value={`${color}`}
                onValueChange={(value) =>
                  onChange(
                    painted(chart.colors, lines, key, Number(value) as Color)
                  )
                }
              >
                {CHART_COLORS.map((color) => (
                  <Swatch
                    key={color}
                    value={`${color}`}
                    aria-label={t(`chartForm.color${color}`)}
                    className={curveClassName[color]}
                  />
                ))}
              </Swatches>
            </div>
          )
        })}
      </div>
    </div>
  )
}

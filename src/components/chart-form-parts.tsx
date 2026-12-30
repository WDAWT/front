import { SlidersHorizontalIcon } from "lucide-react"
import { useId, type ReactNode, type RefObject } from "react"
import { useTranslation } from "react-i18next"

import { ChartMark, curveClassName } from "@/components/chart-mark"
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
import { Toggle } from "@/components/ui/toggle"
import { CHART_COLORS, PERIODS, type Color, type Period } from "@/lib/chart"

// The form of a chart, whatever it is about: where its parts are, and those that are always the same.

type ChartFormFrameProps = {
  isNew: boolean
  isPending: boolean
  onSubmit: () => void
  /** To the templates. */
  onBack?: () => void
  onClose: () => void
  /** Something is lost by going back to the templates. */
  isAsking: boolean
  onStay: () => void
  onLeave?: () => void
  /** On the left. */
  choices: ReactNode
  /** What is not shown at first, under them. */
  moreChoices: ReactNode
  hasMore: boolean
  onHasMore: (hasMore: boolean) => void
  name: { value: string | null; placeholder: string }
  onName: (name: string) => void
  /** The last answer of the API was an error. */
  error: Error | null
  onRetry: () => void
  /** Nothing before its first answer. */
  preview?: ReactNode
  colors?: ReactNode
}

/** The choices on the left, and what they draw on the right: at the top of a phone. */
export function ChartFormFrame({
  isNew,
  isPending,
  onSubmit,
  onBack,
  onClose,
  isAsking,
  onStay,
  onLeave,
  choices,
  moreChoices,
  hasMore,
  onHasMore,
  name,
  onName,
  error,
  onRetry,
  preview,
  colors,
}: ChartFormFrameProps) {
  const { t } = useTranslation()

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader
        back={
          onBack && {
            label: t("chartForm.backToTemplates"),
            onClick: onBack,
            hasCross: true,
          }
        }
      >
        {t(isNew ? "chart.add" : "chartForm.editTitle")}
      </DialogHeader>
      <div className="mt-1.5 flex min-h-0 flex-1 flex-col overflow-y-auto border-t md:mt-3.5 md:grid md:grid-cols-2 md:overflow-hidden">
        <fieldset disabled={isPending} className="contents">
          <div className="grid min-w-0 content-start gap-5.5 px-4.5 pt-5 pb-5.5 max-md:order-2 md:gap-6 md:overflow-y-auto md:pr-6 md:pb-6.5 md:pl-7">
            {choices}
            <Button
              variant="link"
              size="sm"
              aria-expanded={hasMore}
              onClick={() => onHasMore(!hasMore)}
              className="-my-2 -ml-2.5 justify-self-start [&_svg]:size-3.75"
            >
              <SlidersHorizontalIcon />
              {t(hasMore ? "chartForm.fewerOptions" : "chartForm.moreOptions")}
            </Button>
            {hasMore && (
              <div className="grid gap-4 border-t pt-4.5">{moreChoices}</div>
            )}
          </div>
          <div className="[--card:var(--card-of-page)] max-md:contents md:grid md:min-w-0 md:content-start md:gap-5 md:overflow-y-auto md:border-l md:bg-background md:pt-5 md:pr-7 md:pb-6.5 md:pl-6">
            <div className="max-md:order-1 max-md:px-4.5 max-md:pt-4.5 max-md:[--card:var(--popover)]">
              <Field label={t("chartForm.name")} isOptional>
                <Input
                  maxLength={100}
                  autoComplete="off"
                  placeholder={name.placeholder}
                  value={name.value ?? ""}
                  onValueChange={onName}
                />
              </Field>
            </div>
            <div className="min-w-0 max-md:-order-1 max-md:border-b max-md:bg-background max-md:px-4.5 max-md:py-3.5">
              {error && (
                <LoadError error={error} onRetry={onRetry} className="mb-3" />
              )}
              {preview ?? (!error && <Skeleton className="h-85" />)}
            </div>
            {colors}
          </div>
        </fieldset>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" isPending={isPending}>
          {t(isNew ? "chartForm.submitAdd" : "common.save")}
        </Button>
      </DialogFooter>
      <LeaveQuestion
        question={
          isAsking ? { stay: onStay, leave: () => onLeave?.() } : undefined
        }
      />
    </form>
  )
}

const labelClassName = "text-sm font-semibold"

const optionClassName =
  "flex min-h-11 items-center justify-between gap-x-4 gap-y-2 max-md:flex-wrap max-md:*:first:min-w-0 max-md:*:first:flex-1"

/** A choice beside its name. On a phone, it is under it. */
export function Option({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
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

export function OptionSegments<Value extends string>({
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

export function Group({
  label,
  more,
  name = label,
  hint,
  children,
}: GroupProps) {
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

export const Chips = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap gap-2">{children}</div>
)

type PickChipProps = {
  isOn: boolean
  /** Nothing more can be chosen. */
  isDisabled?: boolean
  onPick: () => void
  children: string
}

export const PickChip = ({
  isOn,
  isDisabled,
  onPick,
  children,
}: PickChipProps) => (
  <Toggle
    variant="chip"
    pressed={isOn}
    disabled={isDisabled}
    onPressedChange={onPick}
  >
    {children}
  </Toggle>
)

/** Choosing none of them is the same as choosing them all. */
export function EveryChip(props: Omit<PickChipProps, "children">) {
  const { t } = useTranslation()
  return <PickChip {...props}>{t("chartForm.every")}</PickChip>
}

type PeriodChoiceProps = {
  /** Nothing follows the page. */
  value: Period | null
  onChange: (period: Period | null) => void
}

export function PeriodChoice({ value, onChange }: PeriodChoiceProps) {
  const { t } = useTranslation()

  return (
    <Group label={t("chartForm.period")}>
      <Chips>
        <PickChip isOn={value === null} onPick={() => onChange(null)}>
          {t("chartForm.periodOfPage")}
        </PickChip>
        {PERIODS.map((name) => (
          <PickChip
            key={name}
            isOn={value === name}
            onPick={() => onChange(name)}
          >
            {t(`chart.${name}`)}
          </PickChip>
        ))}
      </Chips>
    </Group>
  )
}

type GoalChoiceProps = {
  ref: RefObject<HTMLInputElement | null>
  unit: string
  /** What it is about, when it does not go without saying. */
  hint?: string
  error?: string
  value: string
  onChange: (goal: string) => void
}

export function GoalChoice({
  ref,
  unit,
  hint,
  error,
  value,
  onChange,
}: GoalChoiceProps) {
  const { t } = useTranslation()
  const id = useId()

  return (
    <div className="grid gap-1.75">
      <div className={optionClassName}>
        <label htmlFor={`${id}-goal`} className={labelClassName}>
          {t("chartForm.goal")}{" "}
          <span className="font-normal text-muted-foreground">
            {t("common.optional")}
          </span>
          {hint && (
            <span className="block text-hint font-normal text-muted-foreground">
              {hint}
            </span>
          )}
        </label>
        <div className="w-31 shrink-0">
          <UnitInput
            ref={ref}
            id={`${id}-goal`}
            unit={unit}
            inputMode="decimal"
            autoComplete="off"
            maxLength={12}
            placeholder="–"
            aria-invalid={error !== undefined}
            aria-describedby={error && `${id}-error`}
            value={value}
            onValueChange={onChange}
            className="pr-14.5 text-right tabular-nums"
          />
        </div>
      </div>
      {error && <ErrorText id={`${id}-error`}>{error}</ErrorText>}
    </div>
  )
}

type LooksProps<Name extends string> = {
  looks: { name: Name; label: string; hint: string; isOn: boolean }[]
  onChange: (name: Name, isOn: boolean) => void
}

/** What only changes the drawing, with one switch for each. */
export function Looks<Name extends string>({
  looks,
  onChange,
}: LooksProps<Name>) {
  const id = useId()

  return looks.map(({ name, label, hint, isOn }) => (
    <div key={name} className={optionClassName}>
      <span>
        <span id={`${id}-${name}`} className={labelClassName}>
          {label}
        </span>
        <span
          id={`${id}-${name}-hint`}
          className="block text-hint text-muted-foreground"
        >
          {hint}
        </span>
      </span>
      <Switch
        aria-labelledby={`${id}-${name}`}
        aria-describedby={`${id}-${name}-hint`}
        checked={isOn}
        onCheckedChange={(isOn) => onChange(name, isOn)}
      />
    </div>
  ))
}

type ColorChoiceProps = {
  lines: {
    key: string
    name: string
    /** For a screen reader: « Couleur de … ». */
    label: string
    mark: Color
    color: Color
  }[]
  onChange: (key: string, color: Color) => void
}

/** One line for each curve. */
export function ColorChoice({ lines, onChange }: ColorChoiceProps) {
  const { t } = useTranslation()
  if (lines.length === 0) return null

  return (
    <div className="grid min-w-0 gap-2.5 max-md:order-3 max-md:px-4.5 max-md:pb-5.5">
      <span className={labelClassName}>{t("chartForm.colors")}</span>
      <div className="rounded-card border bg-card">
        {lines.map(({ key, name, label, mark, color }) => (
          <div
            key={key}
            className="flex min-h-12 flex-wrap items-center gap-x-2.5 border-t py-0.5 pr-2 pl-3.5 leading-[1.35] first:border-t-0"
          >
            <span className="w-3 shrink-0">
              <ChartMark mark={mark} color={color} />
            </span>
            {/* Without room for both, the colours go under it. */}
            <span className="min-w-0 flex-[1_1_7rem] wrap-anywhere">
              {name}
            </span>
            <Swatches
              className="ml-auto"
              aria-label={label}
              value={`${color}`}
              onValueChange={(value) => onChange(key, Number(value) as Color)}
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
        ))}
      </div>
    </div>
  )
}

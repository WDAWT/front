import { Radio } from "@base-ui/react/radio"
import { RadioGroup } from "@base-ui/react/radio-group"

import { cn } from "@/lib/utils"

const MOST = 10
const CHOICES = Array.from({ length: MOST + 1 }, (_, score) => score)

/** Green when high is good, dark when high is hard. */
export type ScaleTone = "good" | "hard"

type ScaleInputProps = {
  /** `null` is no answer, which is not the same as 0. */
  value: number | null
  onChange: (value: number | null) => void
  tone: ScaleTone
  readOnly?: boolean
  "aria-labelledby": string
  "aria-describedby": string
}

/** A score from 0 to 10. The one that is chosen can be taken back. */
export function ScaleInput({
  value,
  onChange,
  tone,
  readOnly = false,
  ...props
}: ScaleInputProps) {
  const isGood = tone === "good"

  return (
    <RadioGroup
      data-slot="scale-input"
      value={value}
      onValueChange={onChange}
      readOnly={readOnly}
      className="grid grid-cols-[repeat(11,minmax(0,1fr))] gap-0.75 md:grid-cols-[repeat(11,30px)] md:gap-1"
      {...props}
    >
      {CHOICES.map((score) => (
        <Radio.Root
          key={score}
          value={score}
          // It gives nothing to the group when it is already chosen.
          onClick={() => score === value && !readOnly && onChange(null)}
          className={cn(
            "flex h-11 cursor-pointer items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground tabular-nums select-none hover:bg-pill-empty",
            value !== null &&
              score > 0 &&
              score < value && [
                "text-foreground",
                isGood
                  ? "bg-pill-soft hover:bg-pill-soft"
                  : "bg-pill-empty-deep hover:bg-pill-empty-deep",
              ],
            score === value &&
              (isGood
                ? "bg-primary text-primary-foreground hover:bg-primary"
                : "bg-fat text-background hover:bg-fat")
          )}
        >
          {score}
        </Radio.Root>
      ))}
    </RadioGroup>
  )
}

type ScaleProps = {
  score: number
  tone: ScaleTone
  /** `lg` is for a sheet. */
  size?: "default" | "lg"
  /** On a grey surface, the empty ones are darker. */
  isOnMuted?: boolean
}

/** The same score to read: ten capsules. What is beside them says it in words. */
export function Scale({
  score,
  tone,
  size = "default",
  isOnMuted,
}: ScaleProps) {
  const isLarge = size === "lg"
  const full = tone === "good" ? "bg-pill" : "bg-fat"
  const empty = isOnMuted ? "bg-pill-empty-deep" : "bg-pill-empty"

  return (
    <span
      aria-hidden="true"
      className={cn("flex shrink-0 gap-[3.5px]", isLarge && "md:gap-1.25")}
    >
      {CHOICES.slice(1).map((step) => (
        <i
          key={step}
          className={cn(
            "w-2 rounded-full",
            isLarge ? "h-5 md:h-6.5 md:w-3.25" : "h-4.5",
            step <= score ? full : empty
          )}
        />
      ))}
    </span>
  )
}

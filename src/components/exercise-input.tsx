import { Autocomplete } from "@base-ui/react/autocomplete"
import { useRef, useState, type ComponentProps } from "react"
import { useTranslation } from "react-i18next"

import { resultClassName } from "@/components/form-lines"
import { Input } from "@/components/ui/input"
import { setText, suggestionsFor, type Exercise } from "@/lib/exercise"
import { cn } from "@/lib/utils"

type ExerciseInputProps = Omit<
  ComponentProps<typeof Input>,
  "value" | "onChange" | "onValueChange"
> & {
  value: string
  onChange: (name: string) => void
  /** Those of the member. */
  exercises: Exercise[]
  /** The names that the task already holds, beside this one. */
  others: string[]
}

/**
 * The name of an exercise, with those of the member under it: a click, a letter or an arrow shows
 * them. Any other name is a new one.
 */
export function ExerciseInput({
  value,
  onChange,
  exercises,
  others,
  ...props
}: ExerciseInputProps) {
  const { t, i18n } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const place = useRef<HTMLDivElement>(null)
  const found = suggestionsFor(exercises, value, others)

  return (
    <Autocomplete.Root
      mode="none"
      openOnInputClick
      open={isOpen && found.length > 0}
      onOpenChange={setIsOpen}
      items={found}
      itemToStringValue={({ name }: Exercise) => name}
      value={value}
      onValueChange={onChange}
    >
      <div ref={place} className="relative">
        <Autocomplete.Input
          render={<Input maxLength={100} autoComplete="off" {...props} />}
        />
      </div>
      {/* It stays under its field, and scrolls with the form. */}
      <Autocomplete.Portal container={place}>
        <Autocomplete.Positioner className="absolute! top-full! right-0! left-0! z-10 transform-none! pt-1 outline-none">
          <Autocomplete.Popup
            ref={showWhole}
            className="max-h-79.5 overflow-y-auto rounded-dialog border bg-popover p-1.5 text-popover-foreground shadow-lift outline-none"
          >
            <Autocomplete.List aria-label={t("exercise.title")}>
              {found.map((exercise) => (
                <Autocomplete.Item
                  key={exercise.id}
                  value={exercise}
                  className={cn(
                    resultClassName,
                    "grid-cols-[minmax(0,1fr)_auto] data-highlighted:bg-muted"
                  )}
                >
                  <span className="wrap-anywhere">{exercise.name}</span>
                  <span className="text-sm leading-[1.4] whitespace-nowrap text-muted-foreground tabular-nums">
                    {exercise.best_set
                      ? setText(exercise.best_set, i18n)
                      : exercise.workouts[0]}
                  </span>
                </Autocomplete.Item>
              ))}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  )
}

/** At the bottom of the form, it would open out of sight. */
function showWhole(popup: HTMLElement | null) {
  popup?.scrollIntoView({ block: "nearest" })
}

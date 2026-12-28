import { Autocomplete } from "@base-ui/react/autocomplete"
import { SearchIcon, XIcon } from "lucide-react"
import { useId, useRef, useState, type RefObject } from "react"
import { useTranslation } from "react-i18next"

import { useMyExercises } from "@/api/my-exercises"
import { resultClassName } from "@/components/form-lines"
import { ErrorText } from "@/components/ui/field"
import { inputVariants } from "@/components/ui/input"
import {
  choicesFor,
  withChoice,
  withoutChoice,
  type ChartFields,
  type Choice,
} from "@/lib/chart-form"
import { withMuscles } from "@/lib/exercise"
import { cn } from "@/lib/utils"

type ChartSearchProps = {
  fields: ChartFields
  onChange: (fields: ChartFields) => void
  /** When nothing is chosen. */
  hint?: string
  error?: string
  ref: RefObject<HTMLInputElement | null>
}

/** The muscles and the exercises of a chart: those that are chosen, and one search for both. */
export function ChartSearch({
  fields,
  onChange,
  hint,
  error,
  ref,
}: ChartSearchProps) {
  const { t, i18n } = useTranslation()
  const { data: mine = [] } = useMyExercises()
  const all = [...fields.exercises, ...mine]
  const names = new Map(
    withMuscles(all, all, i18n).map(({ id, name }) => [id, name])
  )
  const [query, setQuery] = useState("")
  const [isOpen, setIsOpen] = useState(false)
  const place = useRef<HTMLDivElement>(null)
  const id = useId()

  const typed = query.trim()
  const found = choicesFor(query, fields, mine, (muscle) =>
    t(`muscle.${muscle}`)
  )
  const nameOf = ({ id, muscle }: Choice) =>
    muscle ? t(`muscle.${muscle}`) : names.get(id)!
  const chosen = [
    ...fields.muscles.map((id) => ({ id, name: t(`muscle.${id}`) })),
    ...fields.exercises.map(({ id }) => ({ id, name: names.get(id)! })),
  ]

  return (
    <div className="grid min-w-0 gap-2.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {t("chartForm.who")}
      </label>
      {chosen.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {chosen.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-label={t("chartForm.removeOf", { name })}
              onClick={() => {
                onChange(withoutChoice(fields, id))
                // It takes the focus away with it.
                ref.current?.focus()
              }}
              className="inline-flex min-h-9 items-center gap-1.75 rounded-full border border-transparent bg-accent pr-2.5 pl-3.5 text-left text-sm leading-[1.3] font-semibold text-accent-foreground"
            >
              <span className="wrap-anywhere">{name}</span>
              <XIcon className="size-3.5 shrink-0" />
            </button>
          ))}
        </div>
      )}
      <Autocomplete.Root<Choice>
        mode="none"
        openOnInputClick
        // Enter takes the first one.
        autoHighlight
        open={isOpen}
        onOpenChange={setIsOpen}
        items={found}
        itemToStringValue={nameOf}
        value={query}
        onValueChange={(value, { reason }) => {
          // What is chosen goes to the chart, not to the field.
          setQuery(reason === "item-press" ? "" : value)
        }}
      >
        <div ref={place} className="relative">
          <SearchIcon className="pointer-events-none absolute top-3.25 left-3.25 text-muted-foreground" />
          <Autocomplete.Input
            ref={ref}
            id={id}
            maxLength={100}
            autoComplete="off"
            placeholder={t(
              chosen.length > 0 ? "chartForm.searchMore" : "chartForm.search"
            )}
            aria-invalid={error !== undefined}
            aria-describedby={cn((error || hint) && `${id}-text`) || undefined}
            className={cn(inputVariants(), "pl-10")}
            onKeyDown={(event) => {
              // It never sends the form.
              if (event.key === "Enter") event.preventDefault()
            }}
          />
        </div>
        {/* It stays under its field, and scrolls with the form. */}
        <Autocomplete.Portal container={place}>
          <Autocomplete.Positioner className="absolute! top-full! right-0! left-0! z-10 transform-none! pt-1 outline-none">
            <Autocomplete.Popup className="max-h-79.5 overflow-y-auto rounded-dialog border bg-popover p-1.5 text-popover-foreground shadow-lift outline-none">
              <Autocomplete.Empty className="text-hint text-muted-foreground not-empty:px-2.5 not-empty:pt-1.5 not-empty:pb-1">
                {found.length === 0 &&
                  (typed
                    ? t("chartForm.noMatch", { query: typed })
                    : t("chartForm.allThere"))}
              </Autocomplete.Empty>
              <Autocomplete.List aria-label={t("chartForm.who")}>
                {found.map((choice) => (
                  <Autocomplete.Item
                    key={choice.id}
                    value={choice}
                    onClick={() => onChange(withChoice(fields, choice))}
                    className={cn(
                      resultClassName,
                      "grid-cols-[minmax(0,1fr)_auto] data-highlighted:bg-muted"
                    )}
                  >
                    <span className="wrap-anywhere">{nameOf(choice)}</span>
                    <span className="text-sm leading-[1.4] whitespace-nowrap text-muted-foreground tabular-nums">
                      {choice.exercise
                        ? t("exercise.timesDone", {
                            count: choice.exercise.times_done,
                          })
                        : t("muscle.title")}
                    </span>
                  </Autocomplete.Item>
                ))}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
      {error ? (
        <ErrorText id={`${id}-text`}>{error}</ErrorText>
      ) : (
        hint && (
          <p id={`${id}-text`} className="text-hint text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  )
}

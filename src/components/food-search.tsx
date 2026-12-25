import { Autocomplete } from "@base-ui/react/autocomplete"
import { PlusIcon, SearchIcon } from "lucide-react"
import { useState, type Ref } from "react"
import { useTranslation } from "react-i18next"

import { useFoodSearch, type Food } from "@/api/foods"
import { resultClassName, Results } from "@/components/form-lines"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { inputVariants } from "@/components/ui/input"
import { foodName } from "@/lib/foods"
import { energyText } from "@/lib/nutrition"
import { upperFirst } from "@/lib/text"
import { useDebounced } from "@/lib/use-debounced"
import { cn } from "@/lib/utils"

const FEWEST_LETTERS = 2
const MOST_RESULTS = 5
const PAUSE = 200

/** The last line, after the foods. */
const CREATE = "create"
type Result = Food | typeof CREATE

type FoodSearchProps = {
  id: string
  query: string
  onQueryChange: (query: string) => void
  /** Those that the meal already holds. */
  chosenIds: string[]
  onChoose: (food: Food) => void
  /** With the name that was typed, when nothing has it. */
  onCreate: (name: string) => void
  ref?: Ref<HTMLInputElement>
}

/** Its results open under the field and push the rest down. The arrows and Enter choose one. */
export function FoodSearch({
  id,
  query,
  onQueryChange,
  chosenIds,
  onChoose,
  onCreate,
  ref,
}: FoodSearchProps) {
  const { t, i18n } = useTranslation()
  const typed = query.trim()
  const isSearching = typed.length >= FEWEST_LETTERS
  const search = useDebounced(typed, PAUSE)
  const { data, isError, isPlaceholderData } = useFoodSearch(search, {
    enabled: isSearching && search.length >= FEWEST_LETTERS,
  })
  // The answer to what is typed. Before it comes, the one of the last search stays.
  const isAnswered =
    isSearching &&
    search === typed &&
    !isPlaceholderData &&
    (isError || data !== undefined)
  // An empty field starts another search, that nothing answered yet.
  const [hasAnswer, setHasAnswer] = useState(false)
  if (isAnswered && !hasAnswer) setHasAnswer(true)
  if (!isSearching && hasAnswer) setHasAnswer(false)

  const foods = isError
    ? []
    : (data ?? [])
        .filter((food) => !chosenIds.includes(food.id))
        .slice(0, MOST_RESULTS)
  const isShown = isSearching && (isAnswered || hasAnswer)
  const isMissing = isAnswered && foods.length === 0

  return (
    <Autocomplete.Root<Result>
      inline
      open
      mode="none"
      // The arrows wait for the answer: it would put another food under what they chose.
      items={isAnswered ? [...foods, CREATE] : []}
      itemToStringValue={(result) =>
        result === CREATE ? CREATE : foodName(result, i18n.language)
      }
      value={query}
      onValueChange={(value, { reason }) => {
        // What is chosen goes to the meal, not to the field.
        if (reason !== "item-press") onQueryChange(value)
      }}
    >
      <div>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-3.25 left-3.25 text-muted-foreground" />
          <Autocomplete.Input
            ref={ref}
            id={id}
            aria-expanded={isShown}
            data-add=""
            maxLength={100}
            autoComplete="off"
            placeholder={t("meal.search")}
            className={cn(inputVariants(), "pl-10")}
            onKeyDown={(event) => {
              if (!query) return
              // Neither sends the form nor closes it.
              if (event.key === "Enter") event.preventDefault()
              if (event.key === "Escape") {
                event.preventDefault()
                event.stopPropagation()
                onQueryChange("")
              }
            }}
          />
        </div>
        {isShown && (
          <Results>
            {isMissing && (
              <p role="status" className={sourceClassName}>
                {isError
                  ? t("errors.network")
                  : t("meal.noFood", { query: typed })}
              </p>
            )}
            <Autocomplete.List aria-label={t("meal.foods")}>
              {foods.map((food) => (
                <Autocomplete.Item
                  key={food.id}
                  value={food}
                  onClick={() => onChoose(food)}
                  className={cn(
                    resultClassName,
                    "grid-cols-[minmax(0,1fr)_auto] data-highlighted:bg-muted"
                  )}
                >
                  <span>
                    {foodName(food, i18n.language)}
                    {food.owner_id !== null && (
                      <Badge className="ml-2 inline-block">
                        {t("meal.mine")}
                      </Badge>
                    )}
                  </span>
                  <span className="text-sm leading-[1.4] whitespace-nowrap text-muted-foreground tabular-nums">
                    {energyText(food.nutrition.energy_kcal, i18n)}
                  </span>
                </Autocomplete.Item>
              ))}
              <hr role="presentation" className="mx-1 my-1.5" />
              <Autocomplete.Item
                value={CREATE}
                onClick={() => onCreate(isMissing ? upperFirst(typed) : "")}
                className={cn(
                  buttonVariants({ variant: "link", size: "sm" }),
                  "flex w-full cursor-pointer justify-start whitespace-normal data-highlighted:bg-accent"
                )}
              >
                <PlusIcon className="size-3.75" />
                {isMissing
                  ? t("meal.createNamed", { query: typed })
                  : t("food.addTitle")}
              </Autocomplete.Item>
            </Autocomplete.List>
            <p className={sourceClassName}>{t("meal.searchSource")}</p>
          </Results>
        )}
      </div>
    </Autocomplete.Root>
  )
}

const sourceClassName =
  "px-2.5 pt-1.5 pb-1 text-hint leading-normal text-muted-foreground"

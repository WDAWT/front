import { useTranslation } from "react-i18next"

import {
  atLeast,
  gramsText,
  NUTRIENTS,
  type Nutrient,
  type Totals,
} from "@/lib/nutrition"
import { cn } from "@/lib/utils"

const KEYS: Record<Nutrient, string> = {
  carbs: "bg-carbs",
  protein: "bg-protein",
  // It is not in the split capsule.
  fiber: "inset-ring-[1.5px] inset-ring-muted-foreground",
  fat: "bg-fat",
}

const LAYOUTS = {
  /** Four columns, on a card and in a sheet. */
  default: {
    list: "grid grid-cols-4 gap-x-2",
    item: "min-w-0",
    name: "text-hint",
    value: "text-base leading-[1.45]",
  },
  /** One line each, on the home page. */
  rows: {
    list: "",
    item: "flex justify-between gap-3 border-t py-1.75 first:border-t-0",
    name: "text-base leading-[1.45]",
    value: "text-base leading-[1.45]",
  },
  /** One line for all of them, at the bottom of a form. */
  line: {
    list: "grid grid-cols-[repeat(4,auto)] justify-between gap-x-2.5 md:justify-end md:gap-x-6",
    item: "md:flex md:items-center md:gap-1.75",
    name: "text-hint",
    value: "text-sm leading-[1.45]",
  },
}

type NutrientsProps = {
  totals: Totals
  layout?: keyof typeof LAYOUTS
}

/** Carbs, protein, fibre and fat. */
export function Nutrients({ totals, layout = "default" }: NutrientsProps) {
  const { t, i18n } = useTranslation()
  const { list, item, name, value } = LAYOUTS[layout]

  return (
    <dl className={list}>
      {NUTRIENTS.map((nutrient) => (
        <div key={nutrient} className={item}>
          <dt
            className={cn(
              "flex items-center gap-1.5 text-muted-foreground",
              name
            )}
          >
            <i
              aria-hidden="true"
              className={cn(
                "h-2.75 w-1.25 shrink-0 rounded-full",
                KEYS[nutrient]
              )}
            />
            {t(`nutrition.${nutrient}`)}
          </dt>
          <dd className={cn("font-strong tabular-nums", value)}>
            {atLeast(
              gramsText(totals[nutrient], i18n),
              nutrient === "fiber" && totals.has_unknown_fiber,
              i18n
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}

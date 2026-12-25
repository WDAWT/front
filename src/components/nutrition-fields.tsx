import { useId, type Ref } from "react"
import { useTranslation } from "react-i18next"

import type { components } from "@/api/schema"
import { ErrorText, Field } from "@/components/ui/field"
import { UnitInput } from "@/components/ui/input"
import { unitOf } from "@/lib/dose"
import type { ErrorKey } from "@/lib/errors"
import { energyUnit, isWeighed, valuesAmount } from "@/lib/nutrition"
import {
  energyProblem,
  NUTRITION_FIELDS,
  nutritionProblem,
  type NutritionFields as Values,
} from "@/lib/nutrition-form"

type NutritionFieldsProps = {
  /** What the values are for, under their title. */
  unit: components["schemas"]["DoseUnit"]
  values: Values
  onChange: (values: Values) => void
  /** From the form, once it was sent. */
  error?: string
  hint: string
  isRequired?: boolean
  /** After the button that shows them. */
  isFocused?: boolean
  /** The first field that is wrong, or the first one. */
  ref?: Ref<HTMLInputElement>
}

/** Calories, then the four nutrients. Their error, or their hint, is written under the five. */
export function NutritionFields({
  unit,
  values,
  onChange,
  error,
  hint,
  isRequired = false,
  isFocused,
  ref,
}: NutritionFieldsProps) {
  const { t, i18n } = useTranslation()
  const textId = useId()

  const isFor100 = isWeighed(unit)
  // While it is typed, the only thing to say is that kJ were copied.
  const problem = error
    ? nutritionProblem(values, { isFor100, isRequired })
    : energyProblem(values, isFor100)
  // The one to correct first has the focus when the form is sent.
  const [first = "energy_kcal"] =
    nutritionProblem(values, { isFor100, isRequired })?.fields ?? []
  // The API can still refuse what the browser accepts.
  const message = problem?.message ?? (error as ErrorKey | undefined)

  return (
    <>
      <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-5">
        {NUTRITION_FIELDS.map((name, index) => {
          const isEnergy = name === "energy_kcal"
          const isInvalid = problem?.fields.includes(name)
          return (
            <Field
              key={name}
              label={t(`nutrition.${isEnergy ? "energy" : name}`)}
              isInvalid={isInvalid}
            >
              <UnitInput
                ref={name === first ? ref : undefined}
                autoFocus={index === 0 && isFocused}
                unit={
                  isEnergy ? energyUnit(i18n) : unitOf(undefined, "gram", i18n)
                }
                aria-describedby={isInvalid ? textId : undefined}
                inputMode="decimal"
                autoComplete="off"
                // Many labels say nothing about fibre: a food can do without.
                placeholder={name === "fiber" && isRequired ? "?" : undefined}
                value={values[name]}
                onChange={(event) =>
                  onChange({ ...values, [name]: event.target.value })
                }
                className={isEnergy ? "pr-11.5" : "pr-7.5"}
              />
            </Field>
          )
        })}
      </div>
      {message ? (
        <ErrorText id={textId}>
          {t(message, { amount: valuesAmount(unit, i18n) })}
        </ErrorText>
      ) : (
        <p className="text-hint text-muted-foreground">{hint}</p>
      )}
    </>
  )
}

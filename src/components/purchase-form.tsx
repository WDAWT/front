import { useId, useState } from "react"
import { useTranslation } from "react-i18next"

import { ApiError, isOutdated } from "@/api/client"
import type { MySupplement } from "@/api/my-supplements"
import { addRestock, refreshStock } from "@/api/restocks"
import { Button } from "@/components/ui/button"
import { DateInput } from "@/components/ui/date-input"
import { ErrorText, Field } from "@/components/ui/field"
import { UnitInput } from "@/components/ui/input"
import { showErrorToast } from "@/components/ui/toast"
import { today } from "@/lib/dates"
import { unitOf } from "@/lib/dose"
import { errorKey } from "@/lib/errors"
import { formatNumber } from "@/lib/numbers"
import {
  purchaseError,
  type PurchaseError,
  type PurchaseFields,
} from "@/lib/purchase"
import { parseAmount } from "@/lib/supplement-form"
import { useUnsaved } from "@/lib/use-unsaved"

/** The field that each refusal of the API is about. */
const FIELDS: Record<string, keyof PurchaseFields> = {
  invalid_quantity: "quantity",
  future_purchase: "purchased_on",
}

type PurchaseFormProps = {
  supplement: MySupplement
  /** What was bought the last time. People often buy the same again. */
  lastQuantity?: number
  /** Only what is typed: the rest follows the last purchase. */
  typed: Partial<PurchaseFields>
  onType: (typed: Partial<PurchaseFields>) => void
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
}

export function PurchaseForm({
  supplement,
  lastQuantity,
  typed,
  onType,
  onChange,
}: PurchaseFormProps) {
  const { t, i18n } = useTranslation()
  const now = today()
  const suggested: PurchaseFields = {
    purchased_on: now,
    quantity:
      lastQuantity === undefined
        ? ""
        : formatNumber(lastQuantity, i18n.language, { useGrouping: false }),
  }
  const fields = { ...suggested, ...typed }
  const [error, setError] = useState<PurchaseError>()
  const [isPending, setIsPending] = useState(false)
  const errorId = useId()

  useUnsaved(
    fields.purchased_on !== suggested.purchased_on ||
      fields.quantity !== suggested.quantity,
    onChange
  )

  function type(changes: Partial<PurchaseFields>) {
    onType({ ...typed, ...changes })
    setError(undefined)
  }

  async function save() {
    const mistake = purchaseError(fields, now)
    setError(mistake)
    if (mistake || isPending) return

    setIsPending(true)
    try {
      await addRestock(supplement.id, {
        purchased_on: fields.purchased_on,
        quantity: parseAmount(fields.quantity)!,
      })
      onType({})
    } catch (failure) {
      const message = errorKey(failure)
      const code = failure instanceof ApiError ? failure.code : ""
      if (FIELDS[code]) {
        setError({ field: FIELDS[code], message })
      } else {
        showErrorToast(t(message))
        if (isOutdated(failure)) await refreshStock(supplement.id)
      }
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
      className="grid grid-cols-[repeat(2,minmax(0,1fr))] items-end gap-3 md:grid-cols-[repeat(2,minmax(0,1fr))_auto]"
    >
      <Field
        label={t("stock.purchaseDate")}
        isInvalid={error?.field === "purchased_on"}
      >
        <DateInput
          max={now}
          value={fields.purchased_on}
          onChange={({ target }) => type({ purchased_on: target.value })}
          aria-describedby={error && errorId}
        />
      </Field>
      <Field
        label={t("stock.quantity")}
        isInvalid={error?.field === "quantity"}
      >
        <UnitInput
          unit={unitOf(
            parseAmount(fields.quantity),
            supplement.dose_unit,
            i18n
          )}
          inputMode="decimal"
          autoComplete="off"
          value={fields.quantity}
          onChange={({ target }) => type({ quantity: target.value })}
          aria-describedby={error && errorId}
        />
      </Field>
      <Button
        type="submit"
        isPending={isPending}
        className="max-md:col-span-full"
      >
        {t("stock.add")}
      </Button>
      {error && (
        <div role="alert" className="col-span-full">
          <ErrorText id={errorId}>{t(error.message)}</ErrorText>
        </div>
      )}
    </form>
  )
}

import { useTranslation } from "react-i18next"

import type { DietDay } from "@/api/members"
import { deleteDietDay } from "@/api/my-diet-days"
import { DeleteQuestion } from "@/components/delete-question"
import { showToast } from "@/components/ui/toast"
import { holdsMeals } from "@/lib/diet-day"
import { useLatest } from "@/lib/use-latest"

type DeleteDietDayProps = {
  /** Asks before it deletes this one. Nothing to ask without it. */
  day?: DietDay
  /** An admin deletes the one of someone else. */
  isOfSomeoneElse?: boolean
  /** Shows the page without it. */
  refresh: () => Promise<unknown>
  /** Closes what showed it. */
  onDeleted: () => void
  onClose: () => void
}

export function DeleteDietDay({
  day,
  isOfSomeoneElse,
  refresh,
  onDeleted,
  onClose,
}: DeleteDietDayProps) {
  const { t } = useTranslation()
  const shown = useLatest(day)
  if (!shown) return null
  const { kind, workout } = shown
  const hasWorkout = Boolean(workout?.workout)
  const text = hasWorkout
    ? t(`day.delete_${kind}`)
    : t(holdsMeals(kind) ? "day.delete_diet" : "day.deleteEmpty")

  return (
    <DeleteQuestion
      isOpen={day !== undefined}
      onClose={onClose}
      title={t("supplement.deleteTitle", { name: shown.name })}
      text={isOfSomeoneElse ? t("day.deleteAdmin") : text}
      onConfirm={async () => {
        await deleteDietDay(shown.id)
        await refresh()
        showToast(t("day.deleted"))
        onClose()
        onDeleted()
      }}
      onOutdated={refresh}
    />
  )
}

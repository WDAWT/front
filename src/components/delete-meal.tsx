import { useTranslation } from "react-i18next"

import type { DietDay, Meal } from "@/api/members"
import { deleteMeal } from "@/api/my-meals"
import { DeleteQuestion } from "@/components/delete-question"
import { showToast } from "@/components/ui/toast"
import { daysWithMeal } from "@/lib/diet-day"
import { listText } from "@/lib/text"
import type { Deleting } from "@/lib/use-deleting"
import { useLatest } from "@/lib/use-latest"

type DeleteMealProps = {
  /** Asks before it deletes this meal, that some days lose. Nothing to ask without it. */
  deleting?: Deleting<Meal, DietDay>
  /** Shows the page without it. */
  refresh: () => Promise<unknown>
  /** Closes what showed it. */
  onDeleted: () => void
  onClose: () => void
}

export function DeleteMeal({
  deleting,
  refresh,
  onDeleted,
  onClose,
}: DeleteMealProps) {
  const { t, i18n } = useTranslation()
  const shown = useLatest(deleting)
  if (!shown) return null
  const { item: meal, holders } = shown
  const days = daysWithMeal(holders, meal.id).map(({ name }) => name)

  return (
    <DeleteQuestion
      isOpen={deleting !== undefined}
      onClose={onClose}
      title={t("supplement.deleteTitle", { name: meal.name })}
      text={
        days.length === 0
          ? t("meal.deleteUnused")
          : t("meal.deleteUsed", {
              count: days.length,
              days: listText(days, i18n.language),
            })
      }
      onConfirm={async () => {
        await deleteMeal(meal.id)
        await refresh()
        showToast(t("meal.deleted"))
        onClose()
        onDeleted()
      }}
      onOutdated={refresh}
    />
  )
}

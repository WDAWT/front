import { useTranslation } from "react-i18next"

import type { DietDay } from "@/api/members"
import { deleteDietDay } from "@/api/my-diet-days"
import { DeleteQuestion } from "@/components/delete-question"
import { showToast } from "@/components/ui/toast"
import { useLatest } from "@/lib/use-latest"

type DeleteDietDayProps = {
  /** Asks before it deletes this one. Nothing to ask without it. */
  day?: DietDay
  /** An admin deletes the one of someone else. */
  isOfSomeoneElse?: boolean
  /** Shows the page without it. */
  refresh: () => Promise<unknown>
  onClose: () => void
}

export function DeleteDietDay({
  day,
  isOfSomeoneElse,
  refresh,
  onClose,
}: DeleteDietDayProps) {
  const { t } = useTranslation()
  const shown = useLatest(day)
  if (!shown) return null

  return (
    <DeleteQuestion
      isOpen={day !== undefined}
      onClose={onClose}
      title={t("supplement.deleteTitle", { name: shown.name })}
      text={t(isOfSomeoneElse ? "day.deleteAdmin" : `day.delete_${shown.kind}`)}
      onConfirm={async () => {
        await deleteDietDay(shown.id)
        await refresh()
        showToast(t("day.deleted"))
        onClose()
      }}
      onOutdated={refresh}
    />
  )
}

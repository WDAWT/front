import { useTranslation } from "react-i18next"

import {
  deleteHealthEntry,
  refreshMyHealth,
  type HealthEntry,
} from "@/api/health"
import { DeleteQuestion } from "@/components/delete-question"
import { showToast } from "@/components/ui/toast"
import { deleteTitle } from "@/lib/health"

type DeleteEntryProps = {
  isOpen: boolean
  /** Still there while the question closes. */
  entry: HealthEntry
  /** The day in Paris. */
  today: string
  onDeleted: () => void
  onClose: () => void
  /** Once it is deleted, or kept. */
  finalFocus: () => HTMLElement | null
}

/** Only for the owner of the entry. */
export function DeleteEntry({
  isOpen,
  entry,
  today,
  onDeleted,
  onClose,
  finalFocus,
}: DeleteEntryProps) {
  const { t, i18n } = useTranslation()

  return (
    <DeleteQuestion
      isOpen={isOpen}
      onClose={onClose}
      title={deleteTitle(entry, i18n, today)}
      text={t("health.deleteText")}
      onConfirm={async () => {
        await deleteHealthEntry(entry.id)
        await refreshMyHealth()
        showToast(t("health.deleted"))
        onDeleted()
      }}
      onOutdated={refreshMyHealth}
      finalFocus={finalFocus}
    />
  )
}

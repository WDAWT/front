import { Trash2Icon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { isOutdated } from "@/api/client"
import { Button } from "@/components/ui/button"
import { AlertDialog, AlertDialogContent } from "@/components/ui/dialog"
import { showErrorToast } from "@/components/ui/toast"
import { errorKey } from "@/lib/errors"

type DeleteQuestionProps = {
  isOpen: boolean
  onClose: () => void
  title: string
  text: string
  /** Instead of « Supprimer ». */
  action?: string
  /** Deletes it, and says so. */
  onConfirm: () => Promise<void>
  /** It is not there any more, or not yours to delete: the page must be refreshed. */
  onOutdated?: () => Promise<unknown>
  /** Where the focus goes. Without it: to what opened the question. */
  finalFocus?: () => HTMLElement | null
}

/** Asks before something is deleted. When it fails, a toast says why and the question stays. */
export function DeleteQuestion({
  isOpen,
  onClose,
  title,
  text,
  action,
  onConfirm,
  onOutdated,
  finalFocus,
}: DeleteQuestionProps) {
  const { t } = useTranslation()
  const [isPending, setIsPending] = useState(false)

  async function confirm() {
    setIsPending(true)
    try {
      await onConfirm()
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      if (onOutdated && isOutdated(error)) {
        await onOutdated()
        onClose()
      }
    } finally {
      setIsPending(false)
    }
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={onClose}>
      <AlertDialogContent title={title} text={text} finalFocus={finalFocus}>
        <Button variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button
          variant="destructive"
          isPending={isPending}
          onClick={() => void confirm()}
        >
          <Trash2Icon />
          {action ?? t("common.delete")}
        </Button>
      </AlertDialogContent>
    </AlertDialog>
  )
}

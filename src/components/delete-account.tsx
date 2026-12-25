import { Trash2Icon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { deleteMe } from "@/api/me"
import { Button } from "@/components/ui/button"
import { AlertDialog, AlertDialogContent } from "@/components/ui/dialog"
import { showErrorToast } from "@/components/ui/toast"
import { errorKey } from "@/lib/errors"

export function DeleteAccount() {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)

  async function remove() {
    setIsPending(true)
    try {
      // Then this page goes away by itself.
      await deleteMe()
    } catch (error) {
      showErrorToast(t(errorKey(error)))
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="flex items-center justify-between gap-5 max-md:flex-wrap">
      <p className="min-w-55 flex-1 text-sm text-muted-foreground">
        {t("settings.deleteAccountHint")}
      </p>
      <Button variant="outline-destructive" onClick={() => setIsOpen(true)}>
        <Trash2Icon />
        {t("settings.deleteAccount")}
      </Button>
      <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
        <AlertDialogContent
          title={t("settings.deleteAccountTitle")}
          text={t("settings.deleteAccountText")}
        >
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="destructive"
            isPending={isPending}
            onClick={() => void remove()}
          >
            <Trash2Icon />
            {t("common.delete")}
          </Button>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

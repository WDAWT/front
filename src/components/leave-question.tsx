import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { AlertDialog, AlertDialogContent } from "@/components/ui/dialog"
import type { LeaveQuestion as Question } from "@/lib/use-leave-question"

/** Goes inside the dialog of the form, if there is one. */
export function LeaveQuestion({ question }: { question?: Question }) {
  const { t } = useTranslation()

  return (
    <AlertDialog
      open={question !== undefined}
      onOpenChange={() => question?.stay()}
    >
      <AlertDialogContent
        title={t("form.leaveTitle")}
        text={t("form.leaveText")}
      >
        <Button variant="outline" onClick={question?.stay}>
          {t("form.stay")}
        </Button>
        <Button variant="destructive" onClick={question?.leave}>
          {t("form.leave")}
        </Button>
      </AlertDialogContent>
    </AlertDialog>
  )
}

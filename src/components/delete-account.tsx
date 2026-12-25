import { Trash2Icon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { deleteMe } from "@/api/me"
import { DeleteQuestion } from "@/components/delete-question"
import { Button } from "@/components/ui/button"

/** Your own. Then the page goes away by itself, with the session. */
export function DeleteAccount() {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="flex items-center justify-between gap-5 max-md:flex-wrap">
      <p className="min-w-55 flex-1 text-sm text-muted-foreground">
        {t("settings.deleteAccountHint")}
      </p>
      <Button variant="outline-destructive" onClick={() => setIsOpen(true)}>
        <Trash2Icon />
        {t("settings.deleteAccount")}
      </Button>
      <DeleteQuestion
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t("settings.deleteAccountTitle")}
        text={t("settings.deleteAccountText")}
        onConfirm={deleteMe}
      />
    </div>
  )
}

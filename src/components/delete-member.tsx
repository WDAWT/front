import { Trash2Icon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import { deleteMember } from "@/api/members"
import { DeleteQuestion } from "@/components/delete-question"
import { Button } from "@/components/ui/button"
import { showToast } from "@/components/ui/toast"

type DeleteMemberProps = {
  member: { id: string; username: string }
  /** Asks again who is there, and who may delete them. */
  refresh: () => Promise<unknown>
}

/** For an admin, on the profile of someone else. */
export function DeleteMember({ member, refresh }: DeleteMemberProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button variant="outline-destructive" onClick={() => setIsOpen(true)}>
        <Trash2Icon />
        {t("profile.deleteAccount")}
      </Button>
      <DeleteQuestion
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={t("profile.deleteAccountTitle", { username: member.username })}
        text={t("profile.deleteAccountText")}
        onConfirm={async () => {
          await deleteMember(member.id)
          showToast(t("profile.accountDeleted"))
          // This profile does not exist any more: Back must not lead to it.
          await navigate("/", { replace: true })
        }}
        onOutdated={refresh}
      />
    </>
  )
}

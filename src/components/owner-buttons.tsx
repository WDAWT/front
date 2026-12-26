import { CopyIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import { Button, buttonVariants } from "@/components/ui/button"
import { copyLink, editLink } from "@/lib/opened"

type DeleteButtonProps = {
  /** Asks before it deletes. */
  onClick: () => void
  isPending?: boolean
}

/** At the bottom of a sheet. An admin only has this one, on what belongs to someone else. */
export function DeleteButton(props: DeleteButtonProps) {
  const { t } = useTranslation()

  return (
    <Button variant="outline-destructive" className="md:mr-auto" {...props}>
      <Trash2Icon />
      {t("common.delete")}
    </Button>
  )
}

type OwnerButtonsProps = {
  /** What the sheet shows. */
  id: string
  onDelete: () => void
  /** Something is needed before the question. */
  isWaiting?: boolean
}

/** At the bottom of the sheet of a meal, of a workout or of a day of yours. */
export function OwnerButtons({ id, onDelete, isWaiting }: OwnerButtonsProps) {
  const { t } = useTranslation()
  const { state } = useLocation()

  return (
    <>
      <DeleteButton isPending={isWaiting} onClick={onDelete} />
      <Link
        {...copyLink(id)}
        // In its place: the copy closes on the page, not on the first one.
        replace
        state={state}
        className={buttonVariants({ variant: "outline" })}
      >
        <CopyIcon />
        {t("common.duplicate")}
      </Link>
      <Link
        {...editLink(id)}
        className={buttonVariants({ variant: "outline" })}
      >
        <PencilIcon />
        {t("common.edit")}
      </Link>
    </>
  )
}

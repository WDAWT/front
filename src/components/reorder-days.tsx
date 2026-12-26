import { useState } from "react"
import { useTranslation } from "react-i18next"

import { ApiError } from "@/api/client"
import type { DietDay } from "@/api/members"
import { refreshMyDietDays, reorderDietDays } from "@/api/my-diet-days"
import { Line, LineName, Lines, MoveButtons } from "@/components/form-lines"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { errorKey } from "@/lib/errors"
import { inOrder, move } from "@/lib/order"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

type ReorderDaysProps = {
  days: DietDay[]
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
}

/** The inside of a dialog. */
export function ReorderDays({
  days: saved,
  onChange,
  onClose,
}: ReorderDaysProps) {
  const { t } = useTranslation()
  const [ids, setIds] = useState<string[]>([])
  const days = inOrder(saved, ids)
  const hasChanges = days.some((day, index) => day !== saved[index])
  useUnsaved(hasChanges, onChange)
  const isShown = useIsShown()
  const [isPending, setIsPending] = useState(false)

  async function save() {
    setIsPending(true)
    try {
      if (hasChanges) {
        await reorderDietDays(idsOf(days))
        await refreshMyDietDays()
      }
      showToast(t("day.reordered"))
      if (isShown.current) {
        onChange(false)
        onClose()
      }
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      // Another tab may have added a day, or deleted one.
      if (error instanceof ApiError) await refreshMyDietDays()
    } finally {
      setIsPending(false)
    }
  }

  return (
    <>
      <DialogHeader hint={t("day.reorderHint")}>
        {t("day.reorderTitle")}
      </DialogHeader>
      <DialogBody>
        <Lines>
          {days.map(({ id, name }, index) => (
            <Line
              key={id}
              className="grid-cols-[minmax(0,1fr)_44px_44px] gap-x-0"
            >
              <LineName>{name}</LineName>
              <MoveButtons
                name={name}
                index={index}
                count={days.length}
                onMove={(to) => setIds(idsOf(move(days, index, to)))}
              />
            </Line>
          ))}
        </Lines>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button isPending={isPending} onClick={() => void save()}>
          {t("common.save")}
        </Button>
      </DialogFooter>
    </>
  )
}

const idsOf = (days: DietDay[]) => days.map(({ id }) => id)

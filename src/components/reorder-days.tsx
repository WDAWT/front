import { ArrowDownIcon, ArrowUpIcon } from "lucide-react"
import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import { useTranslation } from "react-i18next"

import { ApiError } from "@/api/client"
import type { DietDay } from "@/api/members"
import { refreshMyDietDays, reorderDietDays } from "@/api/my-diet-days"
import { Line, LineName, Lines } from "@/components/form-lines"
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
  const list = useRef<HTMLUListElement>(null)

  function moveTo(from: number, to: number) {
    flushSync(() =>
      setIds(
        move(
          days.map(({ id }) => id),
          from,
          to
        )
      )
    )
    // The focus follows the day. At one end, only its other button can be used.
    const [up, down] = list.current!.children[to].querySelectorAll("button")
    const button = to < from ? up : down
    ;(button.disabled ? (to < from ? down : up) : button).focus()
  }

  async function save() {
    setIsPending(true)
    try {
      if (hasChanges) {
        await reorderDietDays(days.map(({ id }) => id))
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
        <Lines ref={list}>
          {days.map(({ id, name }, index) => (
            <Line
              key={id}
              className="grid-cols-[minmax(0,1fr)_44px_44px] gap-x-0"
            >
              <LineName>{name}</LineName>
              <MoveButton
                aria-label={t("day.moveUp", { name })}
                disabled={index === 0}
                onClick={() => moveTo(index, index - 1)}
              >
                <ArrowUpIcon />
              </MoveButton>
              <MoveButton
                aria-label={t("day.moveDown", { name })}
                disabled={index === days.length - 1}
                onClick={() => moveTo(index, index + 1)}
              >
                <ArrowDownIcon />
              </MoveButton>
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

function MoveButton(
  props: Omit<
    Parameters<typeof Button>[0],
    "variant" | "size" | "className" | "isPending"
  >
) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="text-muted-foreground data-disabled:opacity-35 [&_svg]:size-4.5"
      {...props}
    />
  )
}

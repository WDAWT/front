import { useState } from "react"
import { useTranslation } from "react-i18next"

import { ApiError } from "@/api/client"
import { Line, LineName, Lines, MoveButtons } from "@/components/form-lines"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { errorKey } from "@/lib/errors"
import { inOrder, move } from "@/lib/order"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

type Item = { id: string; name: string }

export type ReorderProps = {
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
  onSaved: () => void
}

/** The inside of a dialog: the days of the member, or their charts, in another order. */
export function Reorder({
  title,
  hint,
  done,
  items: saved,
  save,
  refresh,
  onChange,
  onClose,
  onSaved,
}: ReorderProps & {
  title: string
  hint: string
  /** Says that it is saved. */
  done: string
  items: Item[]
  save: (ids: string[]) => Promise<unknown>
  refresh: () => Promise<unknown>
}) {
  const { t } = useTranslation()
  const [ids, setIds] = useState<string[]>([])
  const items = inOrder(saved, ids)
  const hasChanges = items.some(({ id }, index) => id !== saved[index].id)
  useUnsaved(hasChanges, onChange)
  const isShown = useIsShown()
  const [isPending, setIsPending] = useState(false)

  async function submit() {
    setIsPending(true)
    try {
      if (hasChanges) {
        await save(idsOf(items))
        await refresh()
      }
      showToast(done)
      if (isShown.current) {
        onChange(false)
        onSaved()
      }
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      // Another tab may have added one, or deleted one.
      if (error instanceof ApiError) await refresh()
    } finally {
      setIsPending(false)
    }
  }

  return (
    <>
      <DialogHeader hint={hint}>{title}</DialogHeader>
      <DialogBody>
        <Lines>
          {items.map(({ id, name }, index) => (
            <Line
              key={id}
              className="grid-cols-[minmax(0,1fr)_44px_44px] gap-x-0"
            >
              <LineName>{name}</LineName>
              <MoveButtons
                name={name}
                index={index}
                count={items.length}
                onMove={(to) => setIds(idsOf(move(items, index, to)))}
              />
            </Line>
          ))}
        </Lines>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button isPending={isPending} onClick={() => void submit()}>
          {t("common.save")}
        </Button>
      </DialogFooter>
    </>
  )
}

const idsOf = (items: Item[]) => items.map(({ id }) => id)

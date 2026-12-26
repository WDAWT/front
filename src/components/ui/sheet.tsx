import type { ReactNode } from "react"

import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Drawer, DrawerContent } from "@/components/ui/drawer"
import { useIsPhone } from "@/lib/use-is-phone"

type SheetProps = {
  isOpen: boolean
  onClose: (reason: string) => void
  children: ReactNode
}

/** To read something above a page: a window on a computer, from the bottom on a phone. */
export function Sheet({ isOpen, onClose, children }: SheetProps) {
  const isPhone = useIsPhone()
  const onOpenChange = (_: boolean, { reason }: { reason: string }) =>
    onClose(reason)

  return isPhone ? (
    <Drawer open={isOpen} onOpenChange={onOpenChange}>
      <DrawerContent>{children}</DrawerContent>
    </Drawer>
  ) : (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-220">{children}</DialogContent>
    </Dialog>
  )
}

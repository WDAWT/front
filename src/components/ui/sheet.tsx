import type { ComponentProps, ReactNode } from "react"

import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog"
import { Drawer, DrawerContent } from "@/components/ui/drawer"
import { useIsPhone } from "@/lib/use-is-phone"
import { cn } from "@/lib/utils"

type SheetProps = {
  isOpen: boolean
  onClose: (reason: string) => void
  /** A text, without a table: it is 640px wide on a computer instead of 880px. */
  isText?: boolean
  /** A small table: 720px. */
  isNarrow?: boolean
  /** It starts with one. */
  hasPhoto?: boolean
  /** Where the focus goes once it is closed. Without it: to what opened the sheet. */
  finalFocus?: () => HTMLElement | null
  children: ReactNode
}

/** To read something above a page: a window on a computer, from the bottom on a phone. */
export function Sheet({
  isOpen,
  onClose,
  isText,
  isNarrow,
  hasPhoto,
  finalFocus,
  children,
}: SheetProps) {
  const isPhone = useIsPhone()
  const onOpenChange = (_: boolean, { reason }: { reason: string }) =>
    onClose(reason)

  return isPhone ? (
    <Drawer open={isOpen} onOpenChange={onOpenChange}>
      <DrawerContent hasPhoto={hasPhoto} finalFocus={finalFocus}>
        {children}
      </DrawerContent>
    </Drawer>
  ) : (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        finalFocus={finalFocus}
        className={isText ? "max-w-160" : isNarrow ? "max-w-180" : "max-w-220"}
      >
        {children}
      </DialogContent>
    </Dialog>
  )
}

/** What scrolls. The button that closes the sheet is above it. */
export function SheetBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "grid min-h-0 content-start gap-5 overflow-y-auto px-4.5 pt-5.5 pb-5 *:min-w-0 md:gap-6 md:px-7 md:pt-7 md:pb-6.5",
        className
      )}
      {...props}
    />
  )
}

/** Up to three buttons share the width of a phone. */
export function SheetFooter({ children }: { children: ReactNode }) {
  return (
    <DialogFooter className="max-md:gap-2 max-md:px-3.5 max-md:*:px-2 max-md:[&>:not(:only-child)_svg]:hidden">
      {children}
    </DialogFooter>
  )
}

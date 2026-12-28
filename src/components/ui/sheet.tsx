import { ArrowLeftIcon } from "lucide-react"
import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog"
import { Drawer, DrawerContent } from "@/components/ui/drawer"
import { useIsPhone } from "@/lib/use-is-phone"
import { useLatest } from "@/lib/use-latest"
import { cn } from "@/lib/utils"

/** For a sheet that opens above another one: to take its place. */
const CoverContext = createContext<((isCovered: boolean) => void) | undefined>(
  undefined
)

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

/**
 * To read something above a page: a window on a computer, from the bottom on a phone.
 *
 * One that is among the children of another one takes its place. The other one stays there, hidden,
 * with what was scrolled.
 */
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

  const cover = useContext(CoverContext)
  useLayoutEffect(() => {
    if (!isOpen || !cover) return
    cover(true)
    return () => cover(false)
  }, [isOpen, cover])

  const [isCovered, setIsCovered] = useState(false)
  // When both are closed at once, it does not come back for a moment.
  const isHidden = useLatest(isOpen ? isCovered : undefined)
  const place = {
    isAbove: cover !== undefined,
    className: isHidden ? "invisible" : undefined,
  }

  function onOpenChange(_: boolean, { reason }: { reason: string }) {
    // A second press on the arrow of the one above: this one was not there yet.
    if (isHidden && reason === "outside-press") return
    onClose(reason)
  }
  const content = <CoverContext value={setIsCovered}>{children}</CoverContext>

  return isPhone ? (
    <Drawer open={isOpen} onOpenChange={onOpenChange}>
      <DrawerContent hasPhoto={hasPhoto} finalFocus={finalFocus} {...place}>
        {content}
      </DrawerContent>
    </Drawer>
  ) : (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        finalFocus={finalFocus}
        isAbove={place.isAbove}
        className={cn(
          isText ? "max-w-160" : isNarrow ? "max-w-180" : "max-w-220",
          place.className
        )}
      >
        {content}
      </DialogContent>
    </Dialog>
  )
}

/** For a sheet above another one: how to go back to it, and its name. */
export type SheetBack = { to: string; onClick: () => void }

/** Its name and what follows it, beside the button that closes the sheet. */
export function SheetHead({
  back,
  children,
}: {
  back?: SheetBack
  children: ReactNode
}) {
  const { t } = useTranslation()

  return (
    <div
      className={cn("relative pr-12 wrap-anywhere", back && "pl-9.5 md:pl-10")}
    >
      {back && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("back.step", { name: back.to })}
          onClick={back.onClick}
          className="absolute -top-1.5 -left-2.5"
        >
          <ArrowLeftIcon />
        </Button>
      )}
      {children}
    </div>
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

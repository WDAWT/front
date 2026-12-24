import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { XIcon } from "lucide-react"
import { useRef } from "react"
import { useTranslation } from "react-i18next"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const Dialog = DialogPrimitive.Root
/** Works in a `Drawer` too. */
export const DialogTitle = DialogPrimitive.Title

export function DialogContent({
  className,
  children,
  ...props
}: DialogPrimitive.Popup.Props) {
  const popup = useRef<HTMLDivElement>(null)

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-overlay duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
      <DialogPrimitive.Viewport className="fixed inset-0 z-50 flex items-center justify-center p-6">
        <DialogPrimitive.Popup
          ref={popup}
          data-slot="dialog-content"
          // Its beginning, not the button that closes it.
          initialFocus={popup}
          className={cn(
            "relative flex max-h-full w-full flex-col overflow-hidden rounded-dialog border bg-popover text-popover-foreground shadow-lift duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        >
          <CloseButton className="top-3.5 right-3.5 text-muted-foreground" />
          {children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Viewport>
    </DialogPrimitive.Portal>
  )
}

export function CloseButton({ className }: { className?: string }) {
  const { t } = useTranslation()

  return (
    <DialogPrimitive.Close
      aria-label={t("common.close")}
      className={cn(
        buttonVariants({ variant: "ghost", size: "icon" }),
        "absolute z-10",
        className
      )}
    >
      <XIcon />
    </DialogPrimitive.Close>
  )
}

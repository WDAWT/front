import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { ArrowLeftIcon, XIcon } from "lucide-react"
import { useRef, type ComponentProps } from "react"
import { useTranslation } from "react-i18next"

import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const Dialog = DialogPrimitive.Root
/** Asks before something that cannot be undone. A click outside does not close it. */
export const AlertDialog = AlertDialogPrimitive.Root
/** Works in a `Drawer` too. */
export const DialogTitle = DialogPrimitive.Title

type DialogContentProps = DialogPrimitive.Popup.Props & {
  /** On a phone, it takes the whole screen instead of coming from the bottom. */
  isFull?: boolean
  /** It is narrow, and has no cross: its own buttons close it. */
  isSmall?: boolean
  /** It takes the place of the one under it: the page is not darker for that. */
  isAbove?: boolean
}

export function DialogContent({
  isFull,
  isSmall,
  className,
  children,
  ...props
}: DialogContentProps) {
  const popup = useRef<HTMLDivElement>(null)

  return (
    <Popup
      ref={popup}
      // Its beginning, not the button that closes it.
      initialFocus={popup}
      isFull={isFull}
      className={cn(isSmall && "md:max-w-115", className)}
      {...props}
    >
      {!isSmall && (
        // What scrolls goes under it. The way back of a step takes its place.
        <CloseButton className="top-2.5 right-2.5 bg-popover text-muted-foreground group-has-data-[slot=back]/popup:hidden md:top-3.5 md:right-3.5" />
      )}
      {children}
    </Popup>
  )
}

/** The question comes first, and the focus goes to the first button: the one that changes nothing. */
export function AlertDialogContent({
  title,
  text,
  finalFocus,
  children,
}: {
  title: string
  text: string
  /** Where the focus goes once it is closed. */
  finalFocus?: FinalFocus
  children: ComponentProps<"div">["children"]
}) {
  return (
    <Popup finalFocus={finalFocus} className="md:max-w-115">
      <DialogHeader>{title}</DialogHeader>
      <DialogBody>
        <DialogPrimitive.Description className="wrap-anywhere text-muted-foreground">
          {text}
        </DialogPrimitive.Description>
      </DialogBody>
      <DialogFooter>{children}</DialogFooter>
    </Popup>
  )
}

type FinalFocus = DialogPrimitive.Popup.Props["finalFocus"]

/**
 * Where the focus goes once a dialog is closed. When another one is open by then, such as the form
 * of a sheet, the focus stays there: the page is behind it.
 */
export function focusAbove(finalFocus: FinalFocus): FinalFocus {
  if (typeof finalFocus !== "function") return finalFocus
  return (type) => {
    const target = finalFocus(type)
    const above = [...document.querySelectorAll(OPEN_DIALOG)].at(-1)
    const isBehind =
      above && target instanceof HTMLElement && !above.contains(target)
    return isBehind ? false : target
  }
}

const OPEN_DIALOG = "[role=dialog][data-open], [role=alertdialog][data-open]"

function Popup({
  isFull,
  isAbove = false,
  className,
  finalFocus,
  ...props
}: Omit<DialogContentProps, "isSmall">) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop
        // Above another dialog too.
        forceRender={!isAbove}
        className="fixed inset-0 z-50 bg-overlay duration-100 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0"
      />
      <DialogPrimitive.Viewport className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          className={cn(
            // While it closes, a second click does nothing any more.
            "data-closed:*:pointer-events-none",
            "group/popup relative flex max-h-[94%] w-full flex-col overflow-hidden rounded-t-dialog border-t bg-popover text-popover-foreground shadow-lift duration-100 outline-none [--card:var(--popover)] md:max-h-full md:rounded-dialog md:border data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            isFull &&
              "max-md:h-full max-md:max-h-full max-md:rounded-none max-md:border-0",
            className
          )}
          finalFocus={focusAbove(finalFocus)}
          {...props}
        />
      </DialogPrimitive.Viewport>
    </DialogPrimitive.Portal>
  )
}

type DialogHeaderProps = {
  hint?: string
  /** For a step above another one: how to leave it. The cross is gone, unless it closes them all. */
  back?: { label: string; onClick: () => void; hasCross?: boolean }
  children: string
}

export function DialogHeader({ hint, back, children }: DialogHeaderProps) {
  const title = (
    <DialogTitle className="text-xl font-strong wrap-anywhere">
      {children}
    </DialogTitle>
  )

  if (back) {
    return (
      <div className="flex shrink-0 items-center gap-1.5 pt-4.5 pr-16 pb-1.5 pl-3.5 md:pt-6 md:pr-18">
        <Button
          // What had the focus was in the other step.
          autoFocus
          variant="ghost"
          size="icon"
          data-slot={back.hasCross ? "back-only" : "back"}
          aria-label={back.label}
          onClick={back.onClick}
        >
          <ArrowLeftIcon />
        </Button>
        {title}
      </div>
    )
  }
  return (
    <div className="shrink-0 pt-4.5 pr-16 pb-1.5 pl-4.5 md:pt-6 md:pr-18 md:pl-7">
      {title}
      {hint && <p className="mt-1 text-muted-foreground">{hint}</p>}
    </div>
  )
}

/** What scrolls between the title and the buttons. */
export function DialogBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "grid min-h-0 grow content-start gap-4.5 overflow-y-auto px-4.5 pt-3 pb-5 md:gap-5.5 md:px-7 md:pt-4 md:pb-6.5",
        className
      )}
      {...props}
    />
  )
}

/** Its buttons share the width of a phone. */
export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex shrink-0 justify-end gap-2.5 border-t px-4.5 pt-3 pb-4 max-md:*:flex-1 md:px-7 md:py-4",
        className
      )}
      {...props}
    />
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

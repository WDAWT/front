import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"
import { useRef } from "react"

import { CloseButton, focusAbove } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

export const Drawer = DrawerPrimitive.Root

type DrawerContentProps = DrawerPrimitive.Popup.Props & {
  /** The button that closes it is above a picture: it is quieter above a text. */
  hasPhoto?: boolean
  /** It takes the place of the one under it: the page is not darker for that. */
  isAbove?: boolean
}

/** Comes from the bottom of a phone, and goes away with the finger. */
export function DrawerContent({
  hasPhoto = false,
  isAbove = false,
  className,
  finalFocus,
  children,
  ...props
}: DrawerContentProps) {
  const popup = useRef<HTMLDivElement>(null)

  return (
    <DrawerPrimitive.Portal>
      <DrawerPrimitive.Backdrop
        // The one under it already has one.
        forceRender={!isAbove}
        className="fixed inset-0 z-50 bg-overlay opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0"
      />
      <DrawerPrimitive.Viewport className="fixed inset-0 z-50 flex items-end">
        <DrawerPrimitive.Popup
          ref={popup}
          data-slot="drawer-content"
          initialFocus={popup}
          className={cn(
            // It follows the finger down, but never leaves the bottom of the screen.
            "relative flex max-h-[94%] w-full flex-col overflow-hidden rounded-t-dialog border-t bg-popover text-popover-foreground shadow-lift transition-transform duration-300 outline-none [--card:var(--popover)] data-ending-style:translate-y-full data-starting-style:translate-y-full data-swiping:translate-y-[max(0px,var(--drawer-swipe-movement-y))] data-swiping:duration-0 data-swiping:select-none",
            className
          )}
          finalFocus={focusAbove(finalFocus)}
          {...props}
        >
          <CloseButton
            className={cn(
              "top-2.5 right-2.5 rounded-full bg-popover",
              !hasPhoto && "text-muted-foreground"
            )}
          />
          {/* Only a finger moves it: a mouse clicks, and selects a text. */}
          <DrawerPrimitive.Content className="contents">
            {children}
          </DrawerPrimitive.Content>
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPrimitive.Portal>
  )
}

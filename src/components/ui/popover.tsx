import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { useRef } from "react"

import { cn } from "@/lib/utils"

export const Popover = PopoverPrimitive.Root
export const PopoverTrigger = PopoverPrimitive.Trigger
export const PopoverTitle = PopoverPrimitive.Title

/** Always below its button, and never taller than the room there. */
export function PopoverContent({
  className,
  sideOffset,
  ...props
}: PopoverPrimitive.Popup.Props &
  Pick<PopoverPrimitive.Positioner.Props, "sideOffset">) {
  const popup = useRef<HTMLDivElement>(null)

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        className="isolate z-50 outline-none"
        align="start"
        sideOffset={sideOffset}
        collisionPadding={10}
        collisionAvoidance={{ side: "none", fallbackAxisSide: "none" }}
      >
        <PopoverPrimitive.Popup
          ref={popup}
          data-slot="popover-content"
          initialFocus={popup}
          className={cn(
            "flex max-h-(--available-height) origin-(--transform-origin) flex-col overflow-hidden rounded-dialog border bg-popover text-popover-foreground shadow-lift duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  )
}

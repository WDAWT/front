import { Menu as MenuPrimitive } from "@base-ui/react/menu"

import { segmentClassName, segmentsClassName } from "@/components/ui/segments"
import { cn } from "@/lib/utils"

export const DropdownMenu = MenuPrimitive.Root
export const DropdownMenuTrigger = MenuPrimitive.Trigger
export const DropdownMenuGroup = MenuPrimitive.Group
export const DropdownMenuLabel = MenuPrimitive.GroupLabel

export function DropdownMenuContent({
  className,
  align = "start",
  sideOffset,
  ...props
}: MenuPrimitive.Popup.Props &
  Pick<MenuPrimitive.Positioner.Props, "align" | "sideOffset">) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        className="isolate z-50 outline-none"
        align={align}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          className={cn(
            "max-h-(--available-height) origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-dialog border bg-popover p-1.5 text-popover-foreground shadow-lift duration-100 outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
            className
          )}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  )
}

const itemClassName =
  "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-[10px] px-2.5 font-medium select-none focus-visible:-outline-offset-2 data-highlighted:bg-muted [&_svg]:shrink-0 [&_svg]:text-muted-foreground"

export function DropdownMenuItem({
  className,
  ...props
}: MenuPrimitive.Item.Props) {
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      className={cn(itemClassName, className)}
      {...props}
    />
  )
}

/** `<DropdownMenuLink render={<Link to="/me" />}>` */
export function DropdownMenuLink({
  className,
  ...props
}: MenuPrimitive.LinkItem.Props) {
  return (
    <MenuPrimitive.LinkItem
      data-slot="dropdown-menu-link"
      className={cn(itemClassName, className)}
      closeOnClick
      {...props}
    />
  )
}

/** A few choices side by side. Choosing one keeps the menu open. */
export function DropdownMenuSegments({
  className,
  ...props
}: MenuPrimitive.RadioGroup.Props) {
  return (
    <MenuPrimitive.RadioGroup
      data-slot="dropdown-menu-segments"
      className={cn(segmentsClassName, className)}
      {...props}
    />
  )
}

export function DropdownMenuSegment({
  className,
  ...props
}: MenuPrimitive.RadioItem.Props) {
  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-segment"
      className={cn(segmentClassName, className)}
      {...props}
    />
  )
}

export function DropdownMenuSeparator({
  className,
  ...props
}: MenuPrimitive.Separator.Props) {
  return (
    <MenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("mx-1 my-1.5 h-px bg-border", className)}
      {...props}
    />
  )
}

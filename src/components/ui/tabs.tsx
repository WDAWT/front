import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"

import { cn } from "@/lib/utils"

export const Tabs = TabsPrimitive.Root
export const TabsPanel = TabsPrimitive.Panel

export function TabsList({ className, ...props }: TabsPrimitive.List.Props) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn("flex gap-6 border-b", className)}
      {...props}
    />
  )
}

/** A tab, or a link that looks like one. */
export const tabClassName =
  "min-h-11 border-b-2 border-transparent font-semibold text-muted-foreground select-none"

export function TabsTab({ className, ...props }: TabsPrimitive.Tab.Props) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-tab"
      className={cn(
        tabClassName,
        "-mb-px data-active:border-primary data-active:text-foreground",
        className
      )}
      {...props}
    />
  )
}

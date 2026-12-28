import { Input as InputPrimitive } from "@base-ui/react/input"
import { ChevronDownIcon, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { inputVariants } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type SelectProps = Omit<InputPrimitive.Props, "size" | "render"> & {
  /** Some `<option>`. */
  children: ReactNode
  /** Its arrow is smaller, and closer to the edge. */
  isCompact?: boolean
}

/** The one of the browser: phones show it at its best. */
export function Select({
  isCompact,
  className,
  children,
  ...props
}: SelectProps) {
  return (
    <div className="relative">
      <InputPrimitive
        data-slot="select"
        render={<select>{children}</select>}
        className={cn(
          inputVariants(),
          "appearance-none text-ellipsis disabled:opacity-70",
          isCompact ? "pr-8.5" : "pr-9.5",
          className
        )}
        {...props}
      />
      <ChevronDownIcon
        className={cn(
          "pointer-events-none absolute inset-y-0 my-auto text-muted-foreground",
          isCompact ? "right-2.75 size-4" : "right-3.25"
        )}
      />
    </div>
  )
}

type QuietSelectProps = Omit<SelectProps, "isCompact"> & {
  icon: LucideIcon
  /** Where it is, instead of the end of a line of tabs. */
  place?: string
}

/** It looks like a small link, for what is not a field of a form. */
export function QuietSelect({
  icon: Icon,
  place = "-mr-1 pb-0.5",
  className,
  children,
  ...props
}: QuietSelectProps) {
  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center text-accent-foreground *:[svg]:pointer-events-none *:[svg]:absolute *:[svg]:size-3.75",
        place
      )}
    >
      <Icon className="left-2.25" />
      <InputPrimitive
        data-slot="quiet-select"
        // Its list does not have the colour of the page.
        render={
          <select className="*:bg-popover *:text-popover-foreground">
            {children}
          </select>
        }
        className={cn(
          "min-h-10 cursor-pointer appearance-none rounded-[9px] pr-6.5 pl-7.5 text-sm font-semibold hover:bg-accent pointer-coarse:text-[16px]",
          className
        )}
        {...props}
      />
      <ChevronDownIcon className="right-2" />
    </div>
  )
}

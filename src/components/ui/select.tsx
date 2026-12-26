import { Input as InputPrimitive } from "@base-ui/react/input"
import { ChevronDownIcon, type LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { inputVariants } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type SelectProps = Omit<InputPrimitive.Props, "size" | "render"> & {
  /** Some `<option>`. */
  children: ReactNode
}

/** The one of the browser: phones show it at its best. */
export function Select({ className, children, ...props }: SelectProps) {
  return (
    <div className="relative">
      <InputPrimitive
        data-slot="select"
        render={<select>{children}</select>}
        className={cn(
          inputVariants(),
          "appearance-none pr-9.5 disabled:opacity-70",
          className
        )}
        {...props}
      />
      <ChevronDownIcon className="pointer-events-none absolute inset-y-0 right-3.25 my-auto text-muted-foreground" />
    </div>
  )
}

type QuietSelectProps = SelectProps & { icon: LucideIcon }

/** It looks like a small link, for what is not a field of a form. */
export function QuietSelect({
  icon: Icon,
  className,
  children,
  ...props
}: QuietSelectProps) {
  return (
    <div className="relative -mr-1 inline-flex shrink-0 items-center pb-0.5 text-accent-foreground *:[svg]:pointer-events-none *:[svg]:absolute *:[svg]:size-3.75">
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

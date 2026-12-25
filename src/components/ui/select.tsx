import { Input as InputPrimitive } from "@base-ui/react/input"
import { ChevronDownIcon } from "lucide-react"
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

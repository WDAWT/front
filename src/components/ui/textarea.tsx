import { Input as InputPrimitive } from "@base-ui/react/input"

import { inputVariants } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type TextareaProps = Omit<InputPrimitive.Props, "size" | "render"> & {
  rows?: number
}

export function Textarea({ className, rows, ...props }: TextareaProps) {
  return (
    <InputPrimitive
      data-slot="textarea"
      render={<textarea rows={rows} />}
      className={cn(
        inputVariants(),
        "h-auto min-h-21 resize-y py-2.5",
        className
      )}
      {...props}
    />
  )
}

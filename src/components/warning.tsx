import type { LucideIcon } from "lucide-react"
import type { ComponentProps } from "react"

type WarningProps = Omit<ComponentProps<"div">, "className"> & {
  icon: LucideIcon
}

/** Something to know before going on. It never blocks by itself. */
export function Warning({ icon: Icon, children, ...props }: WarningProps) {
  return (
    <div
      className="flex items-start gap-3 rounded-card bg-warning px-4 py-3.5 text-sm text-warning-foreground"
      {...props}
    >
      <Icon className="mt-px shrink-0" />
      <p>{children}</p>
    </div>
  )
}

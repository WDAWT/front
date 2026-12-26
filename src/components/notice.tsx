import type { LucideIcon } from "lucide-react"

type NoticeProps = { icon: LucideIcon; children: string }

/** A quiet line about what can be done, or not any more. */
export function Notice({ icon: Icon, children }: NoticeProps) {
  return (
    <p className="flex items-center gap-2.5 text-sm text-muted-foreground">
      <Icon className="shrink-0" />
      {children}
    </p>
  )
}

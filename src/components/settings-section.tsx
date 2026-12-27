import { useId, type ReactNode } from "react"

import { cn } from "@/lib/utils"

type SettingsSectionProps = {
  /** For an address that leads to it. */
  id?: string
  title: string
  hint?: string
  /** What the panel holds, from top to bottom. */
  children: ReactNode
}

export function SettingsSection({
  id,
  title,
  hint,
  children,
}: SettingsSectionProps) {
  const titleId = useId()

  return (
    <section
      id={id}
      aria-labelledby={titleId}
      className="grid gap-3.5 border-t py-6.5 *:min-w-0 md:grid-cols-[252px_minmax(0,1fr)] md:gap-x-12 md:py-8"
    >
      <div>
        <h2 id={titleId} className="text-heading font-strong">
          {title}
        </h2>
        {hint && <p className="mt-1.5 text-sm text-muted-foreground">{hint}</p>}
      </div>
      <div className="grid gap-5 rounded-panel border bg-card p-4.5 *:min-w-0 md:p-6">
        {children}
      </div>
    </section>
  )
}

type SettingsLineProps = {
  /** It goes under its name when the phone has no room beside it. */
  isWide?: boolean
  className?: string
  children: ReactNode
}

/** A setting that applies at once: its name, then what changes it. */
export function SettingsLine({
  isWide,
  className,
  children,
}: SettingsLineProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-5 not-first:border-t not-first:pt-5",
        isWide && "max-md:flex-wrap",
        className
      )}
    >
      {children}
    </div>
  )
}

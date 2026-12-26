import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Link, type LinkProps } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type NoticeProps = {
  icon: LucideIcon
  /** On the right: where to change what it says. */
  action?: ReactNode
  className?: string
  children: string
}

/** A quiet line about what can be done, or not any more. */
export function Notice({
  icon: Icon,
  action,
  className,
  children,
}: NoticeProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 text-sm text-muted-foreground",
        className
      )}
    >
      <Icon className="shrink-0" />
      <p className="min-w-0 wrap-anywhere">{children}</p>
      {action}
    </div>
  )
}

export function NoticeLink({ className, ...props }: LinkProps) {
  return (
    <Link
      className={cn(
        buttonVariants({ variant: "link", size: "sm" }),
        "ml-auto",
        className
      )}
      {...props}
    />
  )
}

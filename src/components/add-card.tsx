import { PlusIcon } from "lucide-react"
import { Link } from "react-router"

import { ADD_LINK } from "@/lib/opened"
import { cn } from "@/lib/utils"

/** The first card of a tab of your own profile: it opens the form. */
export function AddCard({
  id,
  className,
  children,
}: {
  id?: string
  className?: string
  children: string
}) {
  return (
    <Link
      id={id}
      {...ADD_LINK}
      className={cn(
        "flex h-full min-h-37.5 items-center justify-center gap-3.5 rounded-card border-[1.5px] border-dashed border-input p-3.5 font-semibold text-accent-foreground hover:border-pill-soft",
        className
      )}
    >
      <span className="grid size-11 place-items-center rounded-full bg-accent">
        <PlusIcon className="size-6.5" />
      </span>
      {children}
    </Link>
  )
}

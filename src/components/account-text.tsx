import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { ignoreSecondClick } from "@/lib/ignore-second-click"
import { useFocusWhen } from "@/lib/use-focus-when"
import { cn } from "@/lib/utils"

type AccountTitleProps = {
  /** It takes the place of a step: the focus goes to it, and a screen reader reads it. */
  isNext?: boolean
  children: string
}

/** The title of a page of the account layout. */
export function AccountTitle({ isNext = false, children }: AccountTitleProps) {
  const title = useFocusWhen<HTMLHeadingElement>(isNext)

  return (
    <h1
      ref={title}
      tabIndex={isNext ? -1 : undefined}
      className="text-3xl leading-[1.3] font-bold outline-none"
    >
      {children}
    </h1>
  )
}

/** What it says, close to the title. */
export function AccountText({ children }: { children: ReactNode }) {
  return (
    <p className="-mt-2 text-pretty text-muted-foreground [&_b]:font-semibold [&_b]:wrap-anywhere [&_b]:text-foreground">
      {children}
    </p>
  )
}

/** What takes the place of a form once it has an answer. */
export function AccountStep({ children }: { children: ReactNode }) {
  return (
    <div onClickCapture={ignoreSecondClick} className="grid gap-5">
      {children}
    </div>
  )
}

type AccountMarkProps = {
  icon: LucideIcon
  /** For something that is over. */
  isOff?: boolean
}

/** The round sign above the title of a page without a form. */
export function AccountMark({ icon: Icon, isOff = false }: AccountMarkProps) {
  return (
    <span
      className={cn(
        "grid size-15 place-items-center rounded-full",
        isOff
          ? "bg-muted text-muted-foreground"
          : "bg-accent text-accent-foreground"
      )}
    >
      <Icon className="size-7 stroke-[1.6]" />
    </span>
  )
}

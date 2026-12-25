import { XIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"
import { flushSync } from "react-dom"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** What a meal or a day holds, in its form. */
export function Lines(props: Omit<ComponentProps<"ul">, "className">) {
  return <ul className="w-full rounded-dialog border" {...props} />
}

/** Its columns are the ones of the page. On a phone, it takes two rows. */
export function Line({ className, ...props }: ComponentProps<"li">) {
  return (
    <li
      className={cn(
        "grid min-h-15 items-center gap-x-3 gap-y-1.5 border-t py-2.5 pr-1 pl-3.5 first:border-t-0 md:gap-y-0 md:py-1.75",
        className
      )}
      {...props}
    />
  )
}

/** A name, with a few words under it. */
export function LineName({
  text,
  children,
}: {
  text?: string
  children: string
}) {
  return (
    <div className="min-w-0 leading-[1.4]">
      <p className="font-medium wrap-anywhere">{children}</p>
      {text && (
        <p>
          <span className="text-hint leading-[1.4] text-muted-foreground">
            {text}
          </span>
        </p>
      )}
    </div>
  )
}

type RemoveButtonProps = {
  "aria-label": string
  onRemove: () => void
  className?: string
}

/**
 * Goes away with its line: the focus goes to the button of the next one, or to what adds another one
 * beside the lines (`data-add`).
 */
export function RemoveButton({
  onRemove,
  className,
  ...props
}: RemoveButtonProps) {
  return (
    <Button
      variant="ghost"
      size="icon"
      data-remove=""
      onClick={(event) => {
        const list = event.currentTarget.closest("ul")!
        const index = [...list.children].findIndex((line) =>
          line.contains(event.currentTarget)
        )
        const group = list.parentElement!
        flushSync(onRemove)
        const others = group.querySelectorAll<HTMLElement>("[data-remove]")
        const next =
          others[Math.min(index, others.length - 1)] ??
          group.querySelector<HTMLElement>("[data-add]")
        next?.focus()
      }}
      className={cn("text-muted-foreground [&_svg]:size-4.5", className)}
      {...props}
    >
      <XIcon />
    </Button>
  )
}

/** Under a field: what can be added, which pushes the rest down. */
export function Results({ children }: { children: ReactNode }) {
  return <div className="mt-2 rounded-dialog border p-1.5">{children}</div>
}

export const resultClassName =
  "grid min-h-11 w-full cursor-pointer items-center gap-3.5 rounded-photo px-2.5 py-1.5 text-left leading-[1.4]"

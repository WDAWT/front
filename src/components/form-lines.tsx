import { ArrowDownIcon, ArrowUpIcon, XIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"
import { flushSync } from "react-dom"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** What a meal, a workout or a day holds, in its form. */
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

const buttonClassName =
  "text-muted-foreground data-disabled:opacity-35 [&_svg]:size-4.5"

type MoveButtonsProps = {
  /** The one of the line. */
  name: string
  /** Its place, among `count` of them. */
  index: number
  count: number
  onMove: (to: number) => void
}

/** Up and down. The focus follows the line. */
export function MoveButtons({ name, index, count, onMove }: MoveButtonsProps) {
  const { t } = useTranslation()

  function moveTo(to: number, list: Element) {
    flushSync(() => onMove(to))
    const [up, down] =
      list.children[to].querySelectorAll<HTMLButtonElement>("[data-move]")
    const [same, other] = to < index ? [up, down] : [down, up]
    // At one end, only the other one can be used.
    ;(same.disabled ? other : same).focus()
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        data-move=""
        aria-label={t("day.moveUp", { name })}
        disabled={index === 0}
        onClick={({ currentTarget }) =>
          moveTo(index - 1, currentTarget.closest("ul")!)
        }
        className={buttonClassName}
      >
        <ArrowUpIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        data-move=""
        aria-label={t("day.moveDown", { name })}
        disabled={index === count - 1}
        onClick={({ currentTarget }) =>
          moveTo(index + 1, currentTarget.closest("ul")!)
        }
        className={buttonClassName}
      >
        <ArrowDownIcon />
      </Button>
    </>
  )
}

type RemoveButtonProps = {
  "aria-label": string
  title?: string
  onRemove: () => void
  disabled?: boolean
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
        const others = group.querySelectorAll<HTMLElement>(
          "[data-remove]:not([data-disabled])"
        )
        const next =
          others[Math.min(index, others.length - 1)] ??
          group.querySelector<HTMLElement>("[data-add]")
        next?.focus()
      }}
      className={cn(buttonClassName, className)}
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

import { ChartLineIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { ChartMark } from "@/components/chart-mark"
import { Card } from "@/components/ui/card"
import type { Color } from "@/lib/chart"
import type { ChartSize } from "@/lib/chart-drawing"
import { cn } from "@/lib/utils"

// What is around a drawing, whatever it is about: its card, its legend, and why it is empty.

type ChartFrameProps = {
  name: string
  /** Under its name. */
  text: string
  size: ChartSize
  /** Several scales, one under the other, need more room on a phone. */
  hasSeveral: boolean
  /** On the right of its name. */
  tools?: ReactNode
  children: ReactNode
}

export function ChartFrame({
  name,
  text,
  size,
  hasSeveral,
  tools,
  children,
}: ChartFrameProps) {
  return (
    <Card
      role="group"
      aria-label={name}
      className={cn(
        "flex flex-col px-3.5 pt-3 pb-2.5 [--gutter:42px] md:px-4 md:pt-3.5 md:pb-3 md:[--gutter:46px]",
        heightOf(size, hasSeveral)
      )}
    >
      <header className="-mr-2.5 mb-1 flex items-start">
        <div className="min-w-0 flex-1">
          <h3 className="text-heading font-strong wrap-anywhere">{name}</h3>
          <p className="text-sm leading-[1.45] wrap-anywhere text-muted-foreground">
            {text}
          </p>
        </div>
        {tools}
      </header>
      {children}
    </Card>
  )
}

/** The height of a drawing follows the window, so that as many as asked fit on the screen. */
function heightOf(size: ChartSize, hasSeveral: boolean): string {
  switch (size) {
    case 1:
      return "[--plot:400px] md:[--plot:clamp(280px,100vh-456px,620px)]"
    case 2:
      return cn(
        "md:[--plot:clamp(260px,100vh-486px,560px)]",
        hasSeveral ? "[--plot:262px]" : "[--plot:190px]"
      )
    case 3:
      return hasSeveral ? "[--plot:190px]" : "[--plot:118px]"
    case 4:
      return "[--plot:clamp(140px,(100vh-616px)/2,240px)]"
    case 6:
      return "[--plot:clamp(130px,(100vh-656px)/2,220px)]"
    case "preview":
      return cn(
        "md:[--plot:250px]",
        hasSeveral ? "[--plot:220px]" : "[--plot:170px]"
      )
  }
}

export type LegendItem = {
  key: string
  name: string
  color: Color
  /** All the bars have the same one. */
  mark: Color
  /** Where it is now. */
  value?: string
  /** Since its first point. */
  gain?: string
}

type LegendProps = {
  items: LegendItem[]
  hidden: string[]
  onChange: (hidden: string[]) => void
}

/** One button for each curve, which hides it and shows it again. */
export function Legend({ items, hidden, onChange }: LegendProps) {
  const { t } = useTranslation()

  return (
    <div className="-mx-1.75 mb-1.5 flex flex-wrap gap-x-1">
      {items.map(({ key, name, color, mark, value, gain }) => {
        const isOn = !hidden.includes(key)
        return (
          <button
            key={key}
            type="button"
            aria-pressed={isOn}
            title={t(isOn ? "chart.hide" : "chart.show")}
            onClick={() =>
              onChange(
                isOn
                  ? [...hidden, key]
                  : hidden.filter((other) => other !== key)
              )
            }
            className={cn(
              "inline-flex min-h-7.5 items-center gap-1.75 rounded-photo px-1.75 text-left text-sm leading-[1.3] hover:bg-muted",
              !isOn && "text-muted-foreground line-through"
            )}
          >
            <ChartMark mark={mark} color={color} isOff={!isOn} />
            <span className="wrap-anywhere">{name}</span>
            {value !== undefined && (
              <b className="font-strong tabular-nums">{value}</b>
            )}
            {gain && (
              <span className="text-hint leading-[1.3] text-muted-foreground tabular-nums">
                {gain}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** In the place of a drawing: why there is none. */
export function NothingToDraw({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-[calc(var(--plot)+32px)] flex-1 place-content-center justify-items-center gap-2.5 p-5 text-center text-muted-foreground">
      <ChartLineIcon className="size-7.5 stroke-[1.4]" />
      {children}
    </div>
  )
}

/** Under a drawing: what helps to read it. */
export const chartNoteClassName = "mt-1.5 text-hint text-muted-foreground"

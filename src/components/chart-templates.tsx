import { useTranslation } from "react-i18next"

import { curveClassName } from "@/components/chart-mark"
import { Button } from "@/components/ui/button"
import { choiceCardClassName } from "@/components/ui/choice-card"
import { DialogBody, DialogHeader } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

type ChartTemplate<Name> = {
  name: Name
  label: string
  hint: string
  /** What it looks like, in 48 by 34. Each line has its colour. */
  drawing: string[]
  /** Bars, and not curves. */
  isBold?: boolean
}

type ChartTemplatesProps<Name> = {
  templates: ChartTemplate<Name>[]
  /** The one that was chosen, on the way back. */
  last?: Name
  /** What they start with is not there yet. */
  isWaiting?: boolean
  onChoose: (template: Name) => void
}

/** Where a new chart starts. */
export function ChartTemplates<Name extends string>({
  templates,
  last,
  isWaiting,
  onChoose,
}: ChartTemplatesProps<Name>) {
  const { t } = useTranslation()

  return (
    <>
      <DialogHeader hint={t("chartForm.templatesText")}>
        {t("chart.add")}
      </DialogHeader>
      <DialogBody data-slot="chart-templates">
        <div className="grid gap-2 md:grid-cols-2 md:gap-2.5">
          {templates.map(({ name, label, hint, drawing, isBold }) => (
            <Button
              key={name}
              autoFocus={name === last}
              disabled={isWaiting}
              onClick={() => onChoose(name)}
              className={cn(
                choiceCardClassName,
                "items-center justify-start gap-3.5 px-3.5 py-2.75 font-normal whitespace-normal text-foreground md:py-3.5 data-disabled:opacity-100"
              )}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 48 34"
                className="h-10.5 w-14.5 rounded-photo bg-muted p-1 group-hover:bg-card"
              >
                {drawing.map((path, index) => (
                  <path
                    key={path}
                    d={path}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={cn(
                      "fill-none stroke-(--curve)",
                      curveClassName[([1, 2, 3] as const)[index]],
                      isBold ? "stroke-5" : "stroke-2"
                    )}
                  />
                ))}
              </svg>
              <span className="min-w-0 flex-1">
                <b className="block text-base leading-[1.4] font-strong">
                  {label}
                </b>
                <span className="block text-sm leading-[1.45] text-muted-foreground">
                  {hint}
                </span>
              </span>
            </Button>
          ))}
        </div>
      </DialogBody>
    </>
  )
}

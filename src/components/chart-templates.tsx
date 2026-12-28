import { useTranslation } from "react-i18next"

import { curveClassName } from "@/components/chart-mark"
import { Button } from "@/components/ui/button"
import { choiceCardClassName } from "@/components/ui/choice-card"
import { DialogBody, DialogHeader } from "@/components/ui/dialog"
import { TEMPLATES, type Template } from "@/lib/chart-form"
import { cn } from "@/lib/utils"

/** What each of them looks like, in 48 by 34. Each line has its colour. */
const DRAWINGS: Record<Template, string[]> = {
  methods: [
    "M4 14L16 11 28 9 44 4",
    "M4 23L16 21 28 20 44 16",
    "M4 30L16 30 28 27 44 26",
  ],
  compare: [
    "M4 30L18 24 30 20 44 8",
    "M4 30L18 27 30 23 44 18",
    "M4 30L18 29 30 27 44 25",
  ],
  two: ["M4 13L16 10 30 8 44 3", "M4 24L16 30 30 23 44 29"],
  volume: ["M6 7H40M6 17H26M6 27H33"],
  often: ["M7 30V22M16 30V14M25 30V22M34 30V14M43 30V6"],
  free: ["M24 9V25M16 17H32"],
}

type ChartTemplatesProps = {
  /** The one that was chosen, on the way back. */
  last?: Template
  /** They need the exercises of the member. */
  isWaiting: boolean
  onChoose: (template: Template) => void
}

/** Where a new chart starts. */
export function ChartTemplates({
  last,
  isWaiting,
  onChoose,
}: ChartTemplatesProps) {
  const { t } = useTranslation()

  return (
    <>
      <DialogHeader hint={t("chartForm.templatesText")}>
        {t("chart.add")}
      </DialogHeader>
      <DialogBody data-slot="chart-templates">
        <div className="grid gap-2 md:grid-cols-2 md:gap-2.5">
          {TEMPLATES.map((name) => (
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
                {DRAWINGS[name].map((path, index) => (
                  <path
                    key={path}
                    d={path}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={cn(
                      "fill-none stroke-(--curve)",
                      curveClassName[([1, 2, 3] as const)[index]],
                      name === "volume" || name === "often"
                        ? "stroke-5"
                        : "stroke-2"
                    )}
                  />
                ))}
              </svg>
              <span className="min-w-0 flex-1">
                <b className="block text-base leading-[1.4] font-strong">
                  {t(`chartForm.${name}`)}
                </b>
                <span className="block text-sm leading-[1.45] text-muted-foreground">
                  {t(`chartForm.${name}_hint`)}
                </span>
              </span>
            </Button>
          ))}
        </div>
      </DialogBody>
    </>
  )
}

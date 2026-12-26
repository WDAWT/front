import { useTranslation } from "react-i18next"

import type { HealthEntry } from "@/api/health"
import { Scale } from "@/components/ui/scale"
import { SCORES } from "@/lib/health"

/** The five scores of an entry, on its card and on the home page. */
export function HealthScores({ entry }: { entry: HealthEntry }) {
  const { t } = useTranslation()

  return (
    <div className="grid gap-1.75 text-sm leading-[1.45]">
      {SCORES.map(({ name, tone }) => {
        const score = entry[name]
        return (
          <p key={name} className="flex min-h-5.5 items-center gap-3.5">
            <span className="min-w-0 flex-1 text-muted-foreground">
              {t(`health.${name}_short`)}
            </span>
            {score === null ? (
              <span className="text-muted-foreground">
                {t("health.noAnswer")}
              </span>
            ) : (
              <>
                <Scale score={score} tone={tone} />
                <b className="w-5.5 text-right font-strong tabular-nums">
                  <span aria-hidden="true">{score}</span>
                  <span className="sr-only">
                    {t("health.outOfTen", { score })}
                  </span>
                </b>
              </>
            )}
          </p>
        )
      })}
    </div>
  )
}

import { PencilIcon, Trash2Icon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import type { HealthEntry } from "@/api/health"
import { Button, buttonVariants } from "@/components/ui/button"
import { DialogTitle } from "@/components/ui/dialog"
import { Figure } from "@/components/ui/figure"
import { Scale } from "@/components/ui/scale"
import { Sheet, SheetBody, SheetFooter } from "@/components/ui/sheet"
import {
  entryName,
  SCORES,
  sleepText,
  sorenessText,
  timeSlept,
  type ScoreTone,
} from "@/lib/health"
import { editLink } from "@/lib/opened"
import { weightText } from "@/lib/task"
import { cn } from "@/lib/utils"

type HealthSheetProps = {
  isOpen: boolean
  /** Still there while the sheet closes. */
  entry?: HealthEntry
  /** The day in Paris. */
  today: string
  /** For its owner only: asks before it deletes the entry. Nobody else can, not even an admin. */
  onDelete?: () => void
  onClose: (reason: string) => void
  /** Where the focus goes then. */
  finalFocus: () => HTMLElement | null
}

/** A health entry, to read. */
export function HealthSheet({
  isOpen,
  entry,
  today,
  onDelete,
  onClose,
  finalFocus,
}: HealthSheetProps) {
  const { t, i18n } = useTranslation()
  const { state } = useLocation()

  return (
    <Sheet isOpen={isOpen} onClose={onClose} finalFocus={finalFocus} isText>
      {entry && (
        <>
          <SheetBody>
            <div className="pr-12">
              <DialogTitle className="text-2xl font-bold max-md:text-[22px]">
                {entryName(entry, i18n, today)}
              </DialogTitle>
              <p className="mt-1.5 text-muted-foreground">
                {t(
                  entry.period === "week"
                    ? "health.weeklyEntry"
                    : "health.dailyEntry"
                )}
              </p>
            </div>
            <Scores entry={entry} />
            <dl className="grid grid-cols-[84px_minmax(0,1fr)] gap-x-4 gap-y-2.5 border-t pt-4.5 md:mx-5 md:grid-cols-[112px_minmax(0,1fr)] md:pt-5.5">
              {entry.weight_kg !== null && (
                <Fact name={t("health.weight")}>
                  {weightText(entry.weight_kg, i18n)}
                </Fact>
              )}
              <Fact name={t("health.soreness")}>{sorenessText(entry, t)}</Fact>
              {entry.notes && (
                <Fact name={t("health.notes")}>{entry.notes}</Fact>
              )}
            </dl>
          </SheetBody>
          {onDelete && (
            <SheetFooter>
              <Button
                variant="outline-destructive"
                onClick={onDelete}
                className="md:mr-auto"
              >
                <Trash2Icon />
                {t("common.delete")}
              </Button>
              <Link
                {...editLink(entry.id)}
                // In its place: the form closes on the page.
                replace
                state={state}
                className={buttonVariants({ variant: "outline" })}
              >
                <PencilIcon />
                {t("common.edit")}
              </Link>
            </SheetFooter>
          )}
        </>
      )}
    </Sheet>
  )
}

/** The sleep on a grey band, then the others. */
function Scores({ entry }: { entry: HealthEntry }) {
  const { t } = useTranslation()
  const { period, sleep_minutes: minutes } = entry
  const [sleep, ...others] = SCORES

  return (
    <>
      <div className="grid items-center gap-1 rounded-tile bg-muted p-4 md:grid-cols-[auto_minmax(0,1fr)] md:gap-x-6 md:px-5 md:py-4.5">
        <p className="flex items-baseline gap-2 md:block">
          {minutes !== null && <Figure>{timeSlept(minutes, t)}</Figure>}
          <span className="text-sm text-muted-foreground">
            {minutes === null
              ? sleepText(entry, t)
              : t(
                  period === "week" ? "health.ofSleepANight" : "health.ofSleep"
                )}
          </span>
        </p>
        <dl>
          <Score
            name={t("health.quality")}
            score={entry[sleep.name]}
            tone={sleep.tone}
            isOnMuted
          />
        </dl>
      </div>
      <dl className="-my-2.5 md:px-5">
        {others.map(({ name, tone }) => (
          <Score
            key={name}
            name={t(`health.${name}`)}
            score={entry[name]}
            tone={tone}
          />
        ))}
      </dl>
    </>
  )
}

type ScoreProps = {
  name: string
  score: number | null
  tone: ScoreTone
  isOnMuted?: boolean
}

function Score({ name, score, tone, isOnMuted }: ScoreProps) {
  const { t } = useTranslation()

  return (
    <div
      className={cn(
        "flex items-center gap-2.5 leading-[1.45] max-md:text-sm md:gap-3.5",
        isOnMuted ? "min-h-6.5" : "min-h-12 border-t first:border-t-0"
      )}
    >
      <dt className="min-w-0 flex-1 text-muted-foreground">{name}</dt>
      <dd
        className={cn(
          "flex items-center gap-2.5 self-stretch md:gap-3.5",
          score === null && "text-muted-foreground"
        )}
      >
        {score === null ? (
          t("health.noAnswer")
        ) : (
          <>
            <Scale score={score} tone={tone} size="lg" isOnMuted={isOnMuted} />
            <b
              className={cn(
                "text-right font-strong tabular-nums md:w-18",
                isOnMuted ? "w-14.5" : "w-16"
              )}
            >
              {t("health.outOfTen", { score })}
            </b>
          </>
        )}
      </dd>
    </div>
  )
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{name}</dt>
      <dd className="min-w-0 wrap-anywhere whitespace-pre-line">{children}</dd>
    </>
  )
}

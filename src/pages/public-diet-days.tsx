import { useState } from "react"
import { useTranslation } from "react-i18next"

import { useDietDays, type DietDay } from "@/api/members"
import { DayContentSheets } from "@/components/day-content-sheets"
import { DeleteDietDay } from "@/components/delete-diet-day"
import { DietCardSkeleton } from "@/components/diet-card"
import { DietDayCard } from "@/components/diet-day-card"
import { DietDaySheet } from "@/components/diet-day-sheet"
import { DeleteButton } from "@/components/owner-buttons"
import { ProfileGrid } from "@/components/profile-grid"
import { isUpToDate, useNothingOpened, useOpened } from "@/lib/opened"
import { usePublicTab } from "@/lib/public-tab"
import { useLatest } from "@/lib/use-latest"

/** The days of someone else. */
export function PublicDietDaysPage() {
  const { t } = useTranslation()
  const { userId, username, canDelete, refresh } = usePublicTab()
  const days = useDietDays(userId)
  const { parameters, close, goBack, closeSaved } = useOpened()
  const opened = days.data?.find(({ id }) => id === parameters.get("day"))
  const shown = useLatest(opened)
  useNothingOpened(
    isUpToDate(days) && parameters.has("day") && !opened,
    closeSaved
  )
  const [deleting, setDeleting] = useState<DietDay>()

  return (
    <>
      <ProfileGrid
        query={days}
        isWaiting={!username}
        skeleton={<DietCardSkeleton />}
        empty={
          <p className="text-muted-foreground">
            {t("profile.noDays", { username })}
          </p>
        }
      >
        {(day) => <DietDayCard day={day} />}
      </ProfileGrid>
      <DietDaySheet
        // The question takes its place, and it comes back without an answer.
        isOpen={opened !== undefined && !deleting}
        day={shown}
        onClose={close}
        buttons={
          canDelete && <DeleteButton onClick={() => setDeleting(shown)} />
        }
      >
        <DayContentSheets
          day={opened}
          days={days.data ?? []}
          parameters={parameters}
          onBack={goBack}
          onClose={close}
        />
      </DietDaySheet>
      <DeleteDietDay
        day={deleting}
        isOfSomeoneElse
        refresh={refresh}
        onDeleted={closeSaved}
        onClose={() => setDeleting(undefined)}
      />
    </>
  )
}

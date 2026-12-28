import { useState } from "react"
import { useTranslation } from "react-i18next"

import {
  useHealthPeriods,
  useMyHealthEntries,
  type HealthEntry,
  type HealthPeriods,
} from "@/api/health"
import { useMe, type Me } from "@/api/me"
import { AddCard } from "@/components/add-card"
import { DeleteEntry } from "@/components/delete-entry"
import { HealthCard, HealthCardSkeleton } from "@/components/health-card"
import { HealthForm } from "@/components/health-form"
import { HealthRule } from "@/components/health-rule"
import { HealthSheet } from "@/components/health-sheet"
import { LeaveQuestion } from "@/components/leave-question"
import { ProfileGrid } from "@/components/profile-grid"
import { ShowMore } from "@/components/show-more"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { dayOf } from "@/lib/dates"
import {
  ADD_ENTRY_ID,
  entryCardId,
  SETTINGS_LINK_ID,
  toFillKey,
} from "@/lib/health"
import { useNothingOpened, useOpened, useOpenedForm } from "@/lib/opened"
import { useNow } from "@/lib/use-now"
import { useOpenedEntry } from "@/lib/use-opened-entry"

/** The last tab of your own profile. */
export function MyHealthPage() {
  const { t } = useTranslation()
  const { data: me } = useMe()
  const entries = useMyHealthEntries()
  const today = dayOf(useNow())
  const periods = useHealthPeriods(today)
  const toFill =
    periods.data && entries.data && toFillKey(periods.data, entries.data.total)

  return (
    <>
      <HealthRule me={me} />
      <ProfileGrid
        query={{
          data: entries.data?.items,
          error:
            // The button under the list says it.
            (entries.isFetchNextPageError ? null : entries.error) ??
            periods.error,
          refetch: () => Promise.all([entries.refetch(), periods.refetch()]),
        }}
        isWaiting={periods.isPending}
        skeleton={<HealthCardSkeleton />}
        first={toFill && <AddCard id={ADD_ENTRY_ID}>{t(toFill)}</AddCard>}
      >
        {(entry) => <HealthCard entry={entry} today={today} />}
      </ProfileGrid>
      <ShowMore query={entries} className="mt-5">
        {t("health.showOlder")}
      </ShowMore>
      {me && (
        <Opened
          me={me}
          entries={entries.data?.items}
          periods={periods.data}
          today={today}
        />
      )}
    </>
  )
}

type OpenedProps = {
  me: Me
  entries?: HealthEntry[]
  periods?: HealthPeriods
  today: string
}

/** What the address opens above the page: a sheet, a form, and what they ask. */
function Opened({ me, entries, periods, today }: OpenedProps) {
  const { parameters, close, goBack, closeSaved, setHasChanges, question } =
    useOpened()
  const id = parameters.get("entry")
  const { opened, shown, isGone } = useOpenedEntry(
    id ?? parameters.get("edit"),
    entries,
    me.id
  )
  const isReading = id !== null && opened !== undefined
  useNothingOpened(isGone, closeSaved)

  // The question takes the place of the sheet, which comes back without an answer.
  const [isDeleting, setIsDeleting] = useState(false)
  if (isDeleting && !isReading) setIsDeleting(false)

  const form = useOpenedForm(parameters, opened ? [opened] : [])

  return (
    <>
      <HealthSheet
        isOpen={isReading && !isDeleting}
        entry={shown}
        today={today}
        onDelete={() => setIsDeleting(true)}
        onClose={close}
        finalFocus={() => focusAfter(shown)}
      />
      {shown && (
        <DeleteEntry
          isOpen={isDeleting && isReading}
          entry={shown}
          today={today}
          onDeleted={closeSaved}
          onClose={() => setIsDeleting(false)}
          finalFocus={() => focusAfter(shown)}
        />
      )}
      {periods && (
        <Dialog
          open={form.isOpen}
          onOpenChange={(_, { reason }) => close(reason)}
        >
          <DialogContent
            isFull
            className="md:max-w-160"
            finalFocus={() => focusAfter(form.item)}
          >
            <HealthForm
              key={form.key}
              entry={form.item}
              periods={periods}
              isShared={me.health_shared}
              today={today}
              isLeaving={question !== undefined}
              onChange={setHasChanges}
              onClose={goBack}
              onSaved={closeSaved}
            />
            <LeaveQuestion question={question} />
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

/** To its card or, when it went away, to what is above the entries. */
function focusAfter(entry?: HealthEntry): HTMLElement | null {
  const ids = [entry && entryCardId(entry.id), ADD_ENTRY_ID, SETTINGS_LINK_ID]
  return ids.reduce<HTMLElement | null>(
    (found, id) => found ?? (id ? document.getElementById(id) : null),
    null
  )
}

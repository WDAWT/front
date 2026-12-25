import { PencilIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { useMe } from "@/api/me"
import {
  refreshMySupplements,
  useMySupplements,
  type MySupplement,
} from "@/api/my-supplements"
import { refreshNotifications } from "@/api/notifications"
import { DeleteSupplement } from "@/components/delete-supplement"
import { LeaveQuestion } from "@/components/leave-question"
import { LoadError } from "@/components/load-error"
import { ProfileGrid, ProfileSkeleton } from "@/components/profile-grid"
import { ProfileHead } from "@/components/profile-head"
import { StockLine } from "@/components/stock-line"
import { StockTab } from "@/components/stock-tab"
import { AddCard, SupplementCard } from "@/components/supplement-card"
import { SupplementForm } from "@/components/supplement-form"
import { SupplementSheet } from "@/components/supplement-sheet"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { today } from "@/lib/dates"
import { editLink, useOpened } from "@/lib/opened"
import { stockLevel } from "@/lib/stock"
import { useLatest } from "@/lib/use-latest"

export function MyProfilePage() {
  const { t } = useTranslation()
  const me = useMe()
  const supplements = useMySupplements()
  const now = today()

  const error = me.error ?? supplements.error
  const alert = error && (
    <LoadError
      error={error}
      onRetry={() => {
        void me.refetch()
        void supplements.refetch()
      }}
      className="mb-7"
    />
  )

  if (!me.data || !supplements.data) return alert ?? <ProfileSkeleton />
  return (
    <>
      <ProfileHead user={me.data} count={supplements.data.length}>
        <Link to="/settings" className={buttonVariants({ variant: "outline" })}>
          <PencilIcon />
          {t("nav.editProfile")}
        </Link>
      </ProfileHead>
      {alert}
      <ProfileGrid>
        <li>
          <AddCard />
        </li>
        {supplements.data.map((supplement) => (
          <li key={supplement.id}>
            <SupplementCard
              supplement={supplement}
              stock={<StockLine supplement={supplement} />}
              // What is missing first.
              tab={stockLevel(supplement, now) === "ok" ? "details" : "stock"}
            />
          </li>
        ))}
      </ProfileGrid>
      <Opened supplements={supplements.data} />
    </>
  )
}

/** What the address opens above the page: a sheet, a form, and what they ask. */
function Opened({ supplements }: { supplements: MySupplement[] }) {
  const { t } = useTranslation()
  const { parameters, tab, showTab, close, setHasChanges, question } =
    useOpened()
  const find = (id: string | null | undefined) =>
    supplements.find((supplement) => supplement.id === id)

  const sheet = find(parameters.get("supplement"))
  const shownSheet = useLatest(sheet)

  const editing = find(parameters.get("edit"))
  const formKey = parameters.has("add") ? "add" : editing?.id
  const shownFormKey = useLatest(formKey)

  const [deleting, setDeleting] = useState<MySupplement>()

  return (
    <>
      <SupplementSheet
        isOpen={sheet !== undefined}
        supplement={shownSheet}
        onClose={close}
        owner={
          shownSheet && {
            tab,
            onTabChange: showTab,
            stock: (
              <StockTab
                key={shownSheet.id}
                supplement={shownSheet}
                onChange={setHasChanges}
              />
            ),
          }
        }
        buttons={
          shownSheet && (
            <>
              <Button
                variant="outline-destructive"
                onClick={() => {
                  // A purchase that was typed goes with it.
                  setHasChanges(false)
                  close()
                  setDeleting(shownSheet)
                }}
                className="md:mr-auto"
              >
                <Trash2Icon />
                {t("common.delete")}
              </Button>
              <Link
                {...editLink(shownSheet.id)}
                className={buttonVariants({ variant: "outline" })}
              >
                <PencilIcon />
                {t("common.edit")}
              </Link>
            </>
          )
        }
      >
        <LeaveQuestion question={question} />
      </SupplementSheet>
      <Dialog
        open={formKey !== undefined}
        onOpenChange={(_, { reason }) => close(reason)}
      >
        <DialogContent isFull className="md:max-w-180">
          <SupplementForm
            key={shownFormKey}
            supplement={find(shownFormKey)}
            onChange={setHasChanges}
            onClose={close}
          />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
      <DeleteSupplement
        supplement={deleting}
        // Its reminders go away with it.
        refresh={() =>
          Promise.all([refreshMySupplements(), refreshNotifications()])
        }
        onClose={() => setDeleting(undefined)}
      />
    </>
  )
}

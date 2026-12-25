import { PencilIcon, Trash2Icon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { refreshMyCard } from "@/api/me"
import type { Meal } from "@/api/members"
import { refreshMyMeals, useMyMeals } from "@/api/my-meals"
import {
  refreshMySupplements,
  useMySupplements,
  type MySupplement,
} from "@/api/my-supplements"
import { refreshNotifications } from "@/api/notifications"
import { AddCard } from "@/components/add-card"
import { DeleteSupplement } from "@/components/delete-supplement"
import { LeaveQuestion } from "@/components/leave-question"
import { ProfileGrid } from "@/components/profile-grid"
import { StockLine } from "@/components/stock-line"
import { StockTab } from "@/components/stock-tab"
import {
  SupplementCard,
  SupplementCardSkeleton,
} from "@/components/supplement-card"
import { SupplementForm } from "@/components/supplement-form"
import { SupplementSheet } from "@/components/supplement-sheet"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { today } from "@/lib/dates"
import { editLink, useOpened } from "@/lib/opened"
import { stockLevel } from "@/lib/stock"
import { useDeleting } from "@/lib/use-deleting"
import { useLatest } from "@/lib/use-latest"

/** The first tab of your own profile. */
export function MySupplementsPage() {
  const { t } = useTranslation()
  const supplements = useMySupplements()
  const now = today()

  return (
    <>
      <ProfileGrid
        query={supplements}
        skeleton={<SupplementCardSkeleton />}
        first={<AddCard>{t("form.addTitle")}</AddCard>}
      >
        {(supplement) => (
          <SupplementCard
            supplement={supplement}
            stock={<StockLine supplement={supplement} />}
            // What is missing first.
            tab={stockLevel(supplement, now) === "ok" ? "details" : "stock"}
          />
        )}
      </ProfileGrid>
      {supplements.data && <Opened supplements={supplements.data} />}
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

  const meals = useMyMeals()
  const { deleting, ask, cancel, isWaiting } = useDeleting<MySupplement, Meal>(
    meals
  )

  return (
    <>
      <SupplementSheet
        isOpen={sheet !== undefined}
        supplement={shownSheet}
        meals={meals.data}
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
                isPending={isWaiting}
                onClick={() => {
                  // A purchase that was typed goes with it.
                  setHasChanges(false)
                  close()
                  void ask(shownSheet)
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
        deleting={deleting}
        // Its reminders go away with it, and its meals lose it.
        refresh={() =>
          Promise.all([
            refreshMySupplements(),
            refreshNotifications(),
            refreshMyMeals(),
            refreshMyCard(),
          ])
        }
        onClose={cancel}
      />
    </>
  )
}

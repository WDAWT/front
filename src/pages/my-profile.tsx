import { PencilIcon, Trash2Icon } from "lucide-react"
import { useCallback, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { useMe } from "@/api/me"
import { useMySupplements, type MySupplement } from "@/api/my-supplements"
import { DeleteSupplement } from "@/components/delete-supplement"
import { LoadError } from "@/components/load-error"
import { ProfileGrid, ProfileSkeleton } from "@/components/profile-grid"
import { ProfileHead } from "@/components/profile-head"
import { StockLine } from "@/components/stock-line"
import { AddCard, SupplementCard } from "@/components/supplement-card"
import { SupplementForm } from "@/components/supplement-form"
import { SupplementSheet } from "@/components/supplement-sheet"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogContent,
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"
import { editLink, useOpened } from "@/lib/opened"
import { useLatest } from "@/lib/use-latest"

export function MyProfilePage() {
  const { t } = useTranslation()
  const me = useMe()
  const supplements = useMySupplements()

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
  const hasChanges = useRef(false)
  const setHasChanges = useCallback((value: boolean) => {
    hasChanges.current = value
  }, [])
  const { parameters, tab, showTab, close, question } = useOpened(
    () => hasChanges.current
  )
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
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <StockLine supplement={shownSheet} />
              </p>
            ),
            buttons: (
              <>
                <Button
                  variant="outline-destructive"
                  onClick={() => {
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
            ),
          }
        }
      />
      <Dialog
        open={formKey !== undefined}
        onOpenChange={(_, { reason }) => {
          // A click beside the form is often a mistake.
          if (reason === "outside-press" && hasChanges.current) return
          close()
        }}
      >
        <DialogContent isFull className="md:max-w-180">
          <SupplementForm
            key={shownFormKey}
            supplement={find(shownFormKey)}
            onChange={setHasChanges}
            onClose={close}
          />
          <AlertDialog
            open={question !== undefined}
            onOpenChange={() => question?.stay()}
          >
            <AlertDialogContent
              title={t("form.leaveTitle")}
              text={t("form.leaveText")}
            >
              <Button variant="outline" onClick={question?.stay}>
                {t("form.stay")}
              </Button>
              <Button variant="destructive" onClick={question?.leave}>
                {t("form.leave")}
              </Button>
            </AlertDialogContent>
          </AlertDialog>
        </DialogContent>
      </Dialog>
      <DeleteSupplement
        supplement={deleting}
        onClose={() => setDeleting(undefined)}
      />
    </>
  )
}

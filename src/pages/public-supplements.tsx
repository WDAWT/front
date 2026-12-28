import { Trash2Icon } from "lucide-react"
import { useTranslation } from "react-i18next"

import {
  useMeals,
  useSupplements,
  type Meal,
  type Supplement,
} from "@/api/members"
import { DeleteSupplement } from "@/components/delete-supplement"
import { ProfileGrid } from "@/components/profile-grid"
import {
  SupplementCard,
  SupplementCardSkeleton,
} from "@/components/supplement-card"
import { SupplementSheet } from "@/components/supplement-sheet"
import { Button } from "@/components/ui/button"
import { isUpToDate, useNothingOpened, useOpened } from "@/lib/opened"
import { usePublicTab } from "@/lib/public-tab"
import { useDeleting } from "@/lib/use-deleting"
import { useLatest } from "@/lib/use-latest"

/** The first tab of the profile of someone else. */
export function PublicSupplementsPage() {
  const { t } = useTranslation()
  const { userId, username, canDelete, refresh } = usePublicTab()
  const supplements = useSupplements(userId)
  const { parameters, close, closeSaved } = useOpened()
  const opened = supplements.data?.find(
    ({ id }) => id === parameters.get("supplement")
  )
  const shown = useLatest(opened)
  useNothingOpened(
    isUpToDate(supplements) && parameters.has("supplement") && !opened,
    closeSaved
  )
  const meals = useMeals(userId, { enabled: shown !== undefined })
  const { deleting, ask, cancel, isWaiting } = useDeleting<Supplement, Meal>(
    meals
  )

  return (
    <>
      <ProfileGrid
        query={supplements}
        isWaiting={!username}
        skeleton={<SupplementCardSkeleton />}
        empty={
          <p className="text-muted-foreground">
            {t("profile.noSupplements", { username })}
          </p>
        }
      >
        {(supplement) => <SupplementCard supplement={supplement} />}
      </ProfileGrid>
      <SupplementSheet
        // The question takes its place, and it comes back without an answer.
        isOpen={opened !== undefined && !deleting}
        supplement={shown}
        meals={meals.data}
        onClose={close}
        buttons={
          canDelete &&
          shown && (
            <Button
              variant="outline-destructive"
              isPending={isWaiting}
              onClick={() => void ask(shown)}
              className="md:mr-auto"
            >
              <Trash2Icon />
              {t("common.delete")}
            </Button>
          )
        }
      />
      <DeleteSupplement
        deleting={deleting}
        refresh={refresh}
        onDeleted={closeSaved}
        onClose={cancel}
      />
    </>
  )
}

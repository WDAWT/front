import { Trash2Icon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { useMeals, useSupplements, type Supplement } from "@/api/members"
import { DeleteSupplement } from "@/components/delete-supplement"
import { ProfileGrid } from "@/components/profile-grid"
import {
  SupplementCard,
  SupplementCardSkeleton,
} from "@/components/supplement-card"
import { SupplementSheet } from "@/components/supplement-sheet"
import { Button } from "@/components/ui/button"
import { useOpened } from "@/lib/opened"
import { usePublicTab } from "@/lib/public-tab"
import { useLatest } from "@/lib/use-latest"

/** The first tab of the profile of someone else. */
export function PublicSupplementsPage() {
  const { t } = useTranslation()
  const { userId, username, canDelete, refresh } = usePublicTab()
  const supplements = useSupplements(userId)
  const { parameters, close } = useOpened()
  const opened = supplements.data?.find(
    ({ id }) => id === parameters.get("supplement")
  )
  const shown = useLatest(opened)
  const { data: meals } = useMeals(userId, { enabled: shown !== undefined })
  const [deleting, setDeleting] = useState<Supplement>()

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
        isOpen={opened !== undefined}
        supplement={shown}
        meals={meals}
        onClose={close}
        buttons={
          canDelete && (
            <Button
              variant="outline-destructive"
              onClick={() => {
                close()
                setDeleting(shown)
              }}
              className="md:mr-auto"
            >
              <Trash2Icon />
              {t("common.delete")}
            </Button>
          )
        }
      />
      <DeleteSupplement
        supplement={deleting}
        meals={meals}
        refresh={refresh}
        onClose={() => setDeleting(undefined)}
      />
    </>
  )
}

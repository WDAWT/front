import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import type { components } from "@/api/schema"
import { CapsulePattern } from "@/components/capsule-pattern"
import { Avatar } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"

const NO_COVER =
  "42 34 24 43 34 42 23 34 42 43 24 43 32 24 42 34 24 43 24 42 34 42 43 24 32 42 34 24 43 42 34 24 23 43"

type ProfileHeadProps = {
  /** Nothing while it loads. */
  user?: components["schemas"]["PublicProfile"]
  /** How many supplements. */
  count?: number
  /** Its buttons. */
  children?: ReactNode
}

export function ProfileHead({ user, count, children }: ProfileHeadProps) {
  const { t } = useTranslation()

  return (
    <header className="-mx-4 -mt-6.5 mb-6 md:mx-0 md:mt-0 md:mb-7">
      <div className="h-30 overflow-hidden bg-muted md:h-37 md:rounded-cover">
        {user?.background_url && (
          <img
            src={user.background_url}
            alt=""
            className="size-full object-cover"
          />
        )}
        {user && !user.background_url && (
          <CapsulePattern
            pairs={NO_COVER}
            className="auto-rows-[132px] grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-x-3 gap-y-4 px-3"
            capsuleClassName="-mt-10 h-33"
          />
        )}
      </div>
      <div className="-mt-9 flex flex-wrap gap-4 px-5">
        <Avatar
          user={user}
          className="relative box-content size-22 border-4 border-background text-[30px]"
        />
        {/* As low as the avatar. A long name grows down, never over the cover. */}
        <div className="flex min-h-24 min-w-0 flex-1 basis-2/5 flex-col justify-end pt-9 pb-1.5">
          {user ? (
            <h1 className="text-2xl leading-[1.2] font-bold tracking-[-0.02em] wrap-anywhere">
              {user.username}
            </h1>
          ) : (
            <Skeleton className="h-6 w-40 max-w-full" />
          )}
          {count !== undefined && (
            <p className="text-muted-foreground">
              {t("profile.supplements", { count })}
            </p>
          )}
        </div>
        {children && (
          <div className="flex w-full items-end gap-2.5 pt-4 pb-1.5 *:flex-1 md:w-auto md:pt-0 md:*:flex-none">
            {children}
          </div>
        )}
      </div>
    </header>
  )
}

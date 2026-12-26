import { useEffect } from "react"
import { useTranslation } from "react-i18next"
import { Navigate, Outlet, useMatches, useSearchParams } from "react-router"

import { settleSession, useSession } from "@/api/session"
import { CapsulePattern } from "@/components/capsule-pattern"
import { LanguageButton, ThemeButton } from "@/components/display-buttons"
import { Wordmark } from "@/components/wordmark"
import { addressAfterLogIn } from "@/lib/log-in-address"

/** The `handle` of the routes that nobody needs once logged in. */
export const VISITORS_ONLY = "visitors-only"

/** Around the pages to log in and to sign up, and those that the links of the e-mails open. */
export function AccountLayout() {
  const { t } = useTranslation()
  const session = useSession()
  const [search] = useSearchParams()
  const isForVisitors = useMatches().some(
    ({ handle }) => handle === VISITORS_ONLY
  )

  // A session can also end here, once the password is changed.
  useEffect(settleSession, [session])

  // In any tab.
  if (session === "member" && isForVisitors) {
    return <Navigate to={addressAfterLogIn(search)} replace />
  }

  return (
    <div className="flex min-h-dvh flex-col md:grid md:grid-cols-2">
      <aside className="flex flex-col justify-between gap-10 overflow-hidden bg-muted px-14 pt-12 pb-13 max-md:hidden">
        <CapsulePattern
          pairs="12 43 15 31 24 53 13 34 21 42 13 25 41 32 51 23 34 12 45 13 21 14 35 23 41 12 53 31"
          className="-mt-24 grid-cols-7 gap-x-3.5 gap-y-4.5"
          capsuleClassName="h-37"
        />
        <div>
          <p className="max-w-[11em] text-5xl font-bold text-balance">
            What Drugs Are We Taking
          </p>
          <p className="mt-3.5 text-lg text-muted-foreground">
            {t("auth.tagline")}
          </p>
        </div>
      </aside>
      <div className="flex flex-1 flex-col bg-card">
        <header className="flex items-center justify-between py-2.5 pr-2.5 pl-4.5 md:justify-end md:px-6 md:py-4.5">
          <div className="md:hidden">
            <Wordmark />
          </div>
          <div className="flex gap-1">
            <LanguageButton />
            <ThemeButton />
          </div>
        </header>
        <CapsulePattern
          pairs="12 45 15 51 24 21 42 14 25"
          className="mt-1 mb-6.5 h-29 grid-cols-9 gap-2 px-4.5 md:hidden"
          capsuleClassName="h-26 gap-0.75"
        />
        <main className="mx-auto w-full max-w-108 px-5 pb-8 md:my-auto md:px-6 md:pt-6 md:pb-18">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

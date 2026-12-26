import { Navigate, Outlet, useLocation, useMatches } from "react-router"

import { useSession } from "@/api/session"
import { EmailReminder } from "@/components/email-reminder"
import { NavigationBar } from "@/components/navigation-bar"
import { logInAddress } from "@/lib/log-in-address"

/** The `handle` of the routes that need an account. */
export const MEMBERS_ONLY = "members-only"

/** Around every page, except those to log in and to sign up, and those of the links of the e-mails. */
export function Layout() {
  const session = useSession()
  const location = useLocation()
  const isForMembers = useMatches().some(
    ({ handle }) => handle === MEMBERS_ONLY
  )

  if (session === "left") return <Navigate to="/login" replace />
  if (session === "deleted" && isForMembers) return <Navigate to="/" replace />
  if (session === "expired" || (session === "visitor" && isForMembers)) {
    return (
      <Navigate
        to={logInAddress(location)}
        state={{ hasExpired: session === "expired" }}
        replace
      />
    )
  }

  return (
    <>
      <NavigationBar />
      <EmailReminder />
      <main className="mx-auto max-w-302 px-4 pt-6.5 pb-12 md:px-6 md:pt-10 md:pb-18">
        <Outlet />
      </main>
    </>
  )
}

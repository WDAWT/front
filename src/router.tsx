import {
  createBrowserRouter,
  Outlet,
  ScrollRestoration,
  useRouteError,
} from "react-router"

import { AccountLayout } from "@/components/account-layout"
import { Layout, MEMBERS_ONLY } from "@/components/layout"
import { LoadError } from "@/components/load-error"
import { LogInPage } from "@/pages/log-in"
import { MembersPage } from "@/pages/members"
import { MyProfilePage } from "@/pages/my-profile"
import { NotFoundPage } from "@/pages/not-found"
import { SettingsPage } from "@/pages/settings"
import { SignUpPage } from "@/pages/sign-up"

/** The addresses of the site. The missing one, `/users/:userId`, arrives with its page. */
export const router = createBrowserRouter([
  {
    Component: Root,
    ErrorBoundary: BrokenPage,
    children: [
      {
        Component: AccountLayout,
        children: [
          { path: "/login", Component: LogInPage },
          { path: "/register", Component: SignUpPage },
        ],
      },
      {
        Component: Layout,
        children: [
          {
            ErrorBoundary: BrokenPage,
            children: [
              { path: "/", Component: MembersPage },
              { path: "/me", Component: MyProfilePage, handle: MEMBERS_ONLY },
              {
                path: "/settings",
                Component: SettingsPage,
                handle: MEMBERS_ONLY,
              },
              { path: "*", Component: NotFoundPage },
            ],
          },
        ],
      },
    ],
  },
])

function Root() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  )
}

/** When a page has a bug, the bar stays. When the bar has one, this takes the whole window. */
function BrokenPage() {
  const error = useRouteError()
  return <LoadError error={error} onRetry={() => window.location.reload()} />
}

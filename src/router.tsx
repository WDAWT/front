import {
  createBrowserRouter,
  Outlet,
  ScrollRestoration,
  useRouteError,
  type Location,
} from "react-router"

import { AccountLayout } from "@/components/account-layout"
import { Layout, MEMBERS_ONLY } from "@/components/layout"
import { LoadError } from "@/components/load-error"
import { LogInPage } from "@/pages/log-in"
import { MembersPage } from "@/pages/members"
import { MyProfilePage } from "@/pages/my-profile"
import { NotFoundPage } from "@/pages/not-found"
import { PublicProfilePage } from "@/pages/public-profile"
import { SettingsPage } from "@/pages/settings"
import { SignUpPage } from "@/pages/sign-up"

/** The addresses of the site. */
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
              { path: "/users/:userId", Component: PublicProfilePage },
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
      <ScrollRestoration getKey={scrollKey} />
    </>
  )
}

/** The first page of a visit always has the same key: another address must not get its position. */
function scrollKey({ key, pathname }: Location): string {
  return key === "default" ? pathname : key
}

/** When a page has a bug, the bar stays. When the bar has one, this takes the whole window. */
function BrokenPage() {
  const error = useRouteError()
  return <LoadError error={error} onRetry={() => window.location.reload()} />
}

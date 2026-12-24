import { createBrowserRouter, useRouteError } from "react-router"

import { Layout } from "@/components/layout"
import { LoadError } from "@/components/load-error"
import { LogInPage, SignUpPage } from "@/pages/accounts"
import { MembersPage } from "@/pages/members"
import { NotFoundPage } from "@/pages/not-found"

/** The addresses of the site. The missing ones, such as `/me`, arrive with their pages. */
export const router = createBrowserRouter([
  {
    Component: Layout,
    ErrorBoundary: BrokenPage,
    children: [
      {
        ErrorBoundary: BrokenPage,
        children: [
          { path: "/", Component: MembersPage },
          { path: "/login", Component: LogInPage },
          { path: "/register", Component: SignUpPage },
          { path: "*", Component: NotFoundPage },
        ],
      },
    ],
  },
])

/** When a page has a bug, the bar stays. When the bar has one, this takes the whole window. */
function BrokenPage() {
  const error = useRouteError()
  return <LoadError error={error} onRetry={() => window.location.reload()} />
}

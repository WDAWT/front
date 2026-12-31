import {
  createBrowserRouter,
  Outlet,
  ScrollRestoration,
  useRouteError,
  type Location,
} from "react-router"

import { isMember, onSessionChange } from "@/api/session"
import { AccountLayout, VISITORS_ONLY } from "@/components/account-layout"
import { Layout, MEMBERS_ONLY } from "@/components/layout"
import { LoadError } from "@/components/load-error"
import { forgetVisits, rememberVisit, startVisits } from "@/lib/use-visits"
import { CalendarPage } from "@/pages/calendar"
import { ConfirmEmailPage } from "@/pages/confirm-email"
import { FeedbackPage } from "@/pages/feedback"
import { ForgottenPasswordPage } from "@/pages/forgotten-password"
import { HomePage } from "@/pages/home"
import { LogInPage } from "@/pages/log-in"
import { MyChartsPage } from "@/pages/my-charts"
import { MyDietDaysPage } from "@/pages/my-diet-days"
import { MyHealthPage } from "@/pages/my-health"
import { MyHealthChartsPage } from "@/pages/my-health-charts"
import { MyHistoryPage } from "@/pages/my-history"
import { MyMealsPage } from "@/pages/my-meals"
import { MyProfilePage } from "@/pages/my-profile"
import { MySupplementsPage } from "@/pages/my-supplements"
import { MyWorkoutsPage } from "@/pages/my-workouts"
import { NotFoundPage } from "@/pages/not-found"
import { PublicDietDaysPage } from "@/pages/public-diet-days"
import { PublicHealthPage } from "@/pages/public-health"
import { PublicMealsPage } from "@/pages/public-meals"
import { PublicProfilePage } from "@/pages/public-profile"
import { PublicSupplementsPage } from "@/pages/public-supplements"
import { PublicWorkoutsPage } from "@/pages/public-workouts"
import { ResetPasswordPage } from "@/pages/reset-password"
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
          { path: "/login", Component: LogInPage, handle: VISITORS_ONLY },
          { path: "/register", Component: SignUpPage, handle: VISITORS_ONLY },
          { path: "/forgotten-password", Component: ForgottenPasswordPage },
          { path: "/reset-password", Component: ResetPasswordPage },
          { path: "/confirm-email", Component: ConfirmEmailPage },
        ],
      },
      { path: "/calendar", Component: CalendarPage },
      {
        Component: Layout,
        children: [
          {
            ErrorBoundary: BrokenPage,
            children: [
              { path: "/", Component: HomePage },
              {
                path: "/users/:userId",
                Component: PublicProfilePage,
                children: [
                  { index: true, Component: PublicSupplementsPage },
                  { path: "meals", Component: PublicMealsPage },
                  { path: "workouts", Component: PublicWorkoutsPage },
                  { path: "days", Component: PublicDietDaysPage },
                  { path: "health", Component: PublicHealthPage },
                ],
              },
              {
                path: "/me",
                Component: MyProfilePage,
                handle: MEMBERS_ONLY,
                children: [
                  { index: true, Component: MySupplementsPage },
                  { path: "meals", Component: MyMealsPage },
                  { path: "workouts", Component: MyWorkoutsPage },
                  { path: "days", Component: MyDietDaysPage },
                  { path: "health", Component: MyHealthPage },
                ],
              },
              {
                path: "/me/health/stats",
                Component: MyHealthChartsPage,
                handle: MEMBERS_ONLY,
              },
              {
                path: "/me/progress",
                Component: MyChartsPage,
                handle: MEMBERS_ONLY,
              },
              {
                path: "/me/progress/history",
                Component: MyHistoryPage,
                handle: MEMBERS_ONLY,
              },
              {
                path: "/settings",
                Component: SettingsPage,
                handle: MEMBERS_ONLY,
              },
              {
                // One route for both tabs: what is chosen there stays from one to the other.
                path: "/feedback/bugs?",
                Component: FeedbackPage,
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

// Before the page is drawn: the way back needs them.
startVisits(router.state.location)
let shown = router.state.location
router.subscribe(({ location, historyAction }) => {
  if (location === shown) return
  shown = location
  rememberVisit(location, historyAction === "PUSH")
})
onSessionChange(() => {
  if (!isMember()) forgetVisits()
})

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

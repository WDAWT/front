import { AppleIcon, ArrowUpDownIcon, PencilIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link, Outlet, useMatch } from "react-router"

import { useMyFoods } from "@/api/foods"
import { useMyHealthEntries } from "@/api/health"
import { useMe } from "@/api/me"
import { useMyDietDays } from "@/api/my-diet-days"
import { useMyMeals } from "@/api/my-meals"
import { useMyWorkouts } from "@/api/my-workouts"
import { LoadError } from "@/components/load-error"
import { ProfileHead } from "@/components/profile-head"
import { ProfileTabs } from "@/components/profile-tabs"
import { buttonVariants } from "@/components/ui/button"
import { FOODS_LINK, REORDER_LINK } from "@/lib/opened"

/** Your own profile, around its tabs. */
export function MyProfilePage() {
  const { t } = useTranslation()
  const { data: me, error, refetch } = useMe()
  const { data: workouts } = useMyWorkouts()
  const { data: health } = useMyHealthEntries()
  const tool = useTool()

  const alert = error && (
    <LoadError error={error} onRetry={() => void refetch()} className="mb-7" />
  )
  if (!me && alert) return alert
  return (
    <>
      <ProfileHead user={me}>
        <Link to="/settings" className={buttonVariants({ variant: "outline" })}>
          <PencilIcon />
          {t("nav.editProfile")}
        </Link>
      </ProfileHead>
      {alert}
      <ProfileTabs
        path="/me"
        user={me}
        workoutsCount={workouts?.length}
        healthCount={health?.total}
        tool={tool}
      />
      <Outlet />
    </>
  )
}

/** What goes with the tab that is open. */
function useTool() {
  const { t } = useTranslation()
  const isOnMeals = useMatch("/me/meals") !== null
  const isOnDays = useMatch("/me/days") !== null

  const { data: meals = [] } = useMyMeals({ subscribed: isOnMeals })
  const { data: foods = [] } = useMyFoods({ subscribed: isOnMeals })
  const { data: days = [] } = useMyDietDays({ subscribed: isOnDays })

  if (isOnMeals && meals.length + foods.length > 0) {
    const name = t("food.listTitle")
    return { link: FOODS_LINK, Icon: AppleIcon, name, longName: name }
  }
  // One day has no order.
  if (isOnDays && days.length > 1) {
    return {
      link: REORDER_LINK,
      Icon: ArrowUpDownIcon,
      name: t("day.reorder"),
      longName: t("day.reorderTitle"),
    }
  }
}

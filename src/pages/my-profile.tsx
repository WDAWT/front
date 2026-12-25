import { AppleIcon, ArrowUpDownIcon, PencilIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link, Outlet, useLocation } from "react-router"

import { useMyFoods } from "@/api/foods"
import { useMe } from "@/api/me"
import { useMyDietDays } from "@/api/my-diet-days"
import { useMyMeals } from "@/api/my-meals"
import { LoadError } from "@/components/load-error"
import { ProfileHead } from "@/components/profile-head"
import { ProfileTabs } from "@/components/profile-tabs"
import { buttonVariants } from "@/components/ui/button"
import { FOODS_LINK, REORDER_LINK } from "@/lib/opened"

/** Your own profile, around its tabs. */
export function MyProfilePage() {
  const { t } = useTranslation()
  const { data: me, error, refetch } = useMe()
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
      <ProfileTabs path="/me" user={me} tool={tool} />
      <Outlet />
    </>
  )
}

/** What goes with the tab that is open. */
function useTool() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const isOnMeals = pathname === "/me/meals"
  const isOnDays = pathname === "/me/days"

  const { data: meals = [] } = useMyMeals({ enabled: isOnMeals })
  const { data: foods = [] } = useMyFoods({ enabled: isOnMeals })
  const { data: days = [] } = useMyDietDays({ enabled: isOnDays })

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

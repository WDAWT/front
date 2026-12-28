import type { LucideIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link, type LinkProps } from "react-router"

import type { components } from "@/api/schema"
import { PageTabs } from "@/components/page-tabs"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** One line for each kind of thing that a profile holds. More will come. */
const TABS = [
  {
    path: "",
    name: "profile.tabSupplements",
    shortName: "profile.tabSupplementsShort",
    count: "supplements_count",
  },
  {
    path: "/meals",
    name: "profile.tabMeals",
    shortName: "profile.tabMeals",
    count: "meals_count",
  },
  {
    path: "/workouts",
    name: "profile.tabWorkouts",
    shortName: "profile.tabWorkouts",
    count: "workouts_count",
  },
  {
    path: "/days",
    name: "profile.tabDays",
    shortName: "profile.tabDays",
    count: "diet_days_count",
  },
  {
    path: "/health",
    name: "profile.tabHealth",
    shortName: "profile.tabHealth",
    count: "health_count",
  },
] as const

type CountName = (typeof TABS)[number]["count"]

type Tool = {
  link: LinkProps
  Icon: LucideIcon
  name: string
  /** For the button of a phone. */
  phoneName: string
}

type ProfileTabsProps = {
  /** The address of the profile. */
  path: string
  /** Nothing while it loads. */
  user?: Pick<
    components["schemas"]["PublicProfile"],
    Exclude<CountName, "workouts_count" | "health_count">
  >
  /** The profile does not have it, nor the next one. */
  workoutsCount?: number
  /** Nothing when nobody else can know it. */
  healthCount?: number
  /** For its owner: on the right, or under the tabs of a phone. */
  tools?: Tool[]
}

export function ProfileTabs({
  path,
  user,
  workoutsCount,
  healthCount,
  tools = [],
}: ProfileTabsProps) {
  const { t } = useTranslation()
  const counts = user && {
    ...user,
    workouts_count: workoutsCount,
    health_count: healthCount,
  }

  return (
    <>
      <PageTabs
        label={t("profile.tabs")}
        tabs={TABS.map(({ path: tab, name, shortName, count }) => ({
          path: path + tab,
          count: counts?.[count],
          name: (
            <>
              <span className="md:hidden">{t(shortName)}</span>
              <span className="max-md:hidden">{t(name)}</span>
            </>
          ),
        }))}
      >
        {tools.length > 0 && (
          <div className="-mr-2.5 mb-0.5 flex gap-1 max-md:hidden">
            {tools.map(({ link, Icon, name }) => (
              <Link
                key={name}
                {...link}
                className={cn(buttonVariants({ variant: "link", size: "sm" }))}
              >
                <Icon className="size-3.75" />
                {name}
              </Link>
            ))}
          </div>
        )}
      </PageTabs>
      {tools.length > 0 && (
        <div className="mb-3.5 flex gap-2.5 *:flex-1 md:hidden">
          {tools.map(({ link, Icon, phoneName }) => (
            <Link
              key={phoneName}
              {...link}
              className={buttonVariants({ variant: "outline" })}
            >
              <Icon />
              {phoneName}
            </Link>
          ))}
        </div>
      )}
    </>
  )
}

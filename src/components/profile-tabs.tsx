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
    path: "/days",
    name: "profile.tabDays",
    shortName: "profile.tabDaysShort",
    count: "diet_days_count",
  },
] as const

type ProfileTabsProps = {
  /** The address of the profile. */
  path: string
  /** Nothing while it loads. */
  user?: Pick<
    components["schemas"]["PublicProfile"],
    (typeof TABS)[number]["count"]
  >
  /** For its owner: on the right, or under the tabs of a phone. */
  tool?: { link: LinkProps; Icon: LucideIcon; name: string; longName: string }
}

export function ProfileTabs({ path, user, tool }: ProfileTabsProps) {
  const { t } = useTranslation()

  return (
    <>
      <PageTabs
        label={t("profile.tabs")}
        tabs={TABS.map(({ path: tab, name, shortName, count }) => ({
          path: path + tab,
          count: user?.[count],
          name: (
            <>
              <span className="md:hidden">{t(shortName)}</span>
              <span className="max-md:hidden">{t(name)}</span>
            </>
          ),
        }))}
      >
        {tool && (
          <Link
            {...tool.link}
            className={cn(
              buttonVariants({ variant: "link", size: "sm" }),
              "-mr-2.5 mb-0.5 max-md:hidden"
            )}
          >
            <tool.Icon className="size-3.75" />
            {tool.name}
          </Link>
        )}
      </PageTabs>
      {tool && (
        <Link
          {...tool.link}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "mb-3.5 flex md:hidden"
          )}
        >
          <tool.Icon />
          {tool.longName}
        </Link>
      )}
    </>
  )
}

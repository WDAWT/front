import type { LucideIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link, NavLink, type LinkProps } from "react-router"

import type { components } from "@/api/schema"
import { buttonVariants } from "@/components/ui/button"
import { tabClassName } from "@/components/ui/tabs"
import { formatNumber } from "@/lib/numbers"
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
  const { t, i18n } = useTranslation()

  return (
    <>
      <div className="-mx-4 mb-4 flex items-end justify-between gap-6 border-b px-4 md:mx-0 md:mb-5 md:px-0">
        <nav aria-label={t("profile.tabs")} className="min-w-0">
          <ul className="-mb-px flex [scrollbar-width:none] gap-5.5 overflow-x-auto md:gap-7">
            {TABS.map((tab) => {
              const count = user?.[tab.count] ?? 0
              return (
                <li key={tab.path} className="shrink-0">
                  <NavLink
                    to={path + tab.path}
                    end
                    preventScrollReset
                    className={cn(
                      tabClassName,
                      // What scrolls would cut the outline of the focus.
                      "flex items-center whitespace-nowrap -outline-offset-2 aria-[current=page]:border-primary aria-[current=page]:text-foreground"
                    )}
                  >
                    <span>
                      <span className="md:hidden">{t(tab.shortName)}</span>
                      <span className="max-md:hidden">{t(tab.name)}</span>
                      {count > 0 && (
                        <span className="ml-0.75 font-medium text-muted-foreground tabular-nums">
                          {`\u00a0${formatNumber(count, i18n.language)}`}
                        </span>
                      )}
                    </span>
                  </NavLink>
                </li>
              )
            })}
          </ul>
        </nav>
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
      </div>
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

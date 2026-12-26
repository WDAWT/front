import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { NavLink } from "react-router"

import { tabClassName } from "@/components/ui/tabs"
import { formatNumber } from "@/lib/numbers"
import { cn } from "@/lib/utils"

type PageTabsProps = {
  /** The name of the group, for a screen reader. */
  label: string
  tabs: { path: string; name: ReactNode; count?: number }[]
  /** On the right. */
  children?: ReactNode
}

/** Tabs that are pages: each one has its address. Its number is only written when there is one. */
export function PageTabs({ label, tabs, children }: PageTabsProps) {
  const { i18n } = useTranslation()

  return (
    <div className="-mx-4 mb-4 flex items-end justify-between gap-2 border-b px-4 md:mx-0 md:mb-5 md:gap-6 md:px-0">
      <nav aria-label={label} className="min-w-0">
        <ul className="-mb-px flex [scrollbar-width:none] gap-5.5 overflow-x-auto md:gap-7">
          {tabs.map(({ path, name, count = 0 }) => (
            <li key={path} className="shrink-0">
              <NavLink
                to={path}
                end
                preventScrollReset
                className={cn(
                  tabClassName,
                  // What scrolls would cut the outline of the focus.
                  "flex items-center whitespace-nowrap -outline-offset-2 aria-[current=page]:border-primary aria-[current=page]:text-foreground"
                )}
              >
                <span>
                  {name}
                  {count > 0 && (
                    <span className="ml-0.75 font-medium text-muted-foreground tabular-nums">
                      {`\u00a0${formatNumber(count, i18n.language)}`}
                    </span>
                  )}
                </span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      {children}
    </div>
  )
}

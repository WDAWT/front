import { useEffect, useRef, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { NavLink, useLocation } from "react-router"

import { tabClassName } from "@/components/ui/tabs"
import { formatNumber } from "@/lib/numbers"
import { cn } from "@/lib/utils"

type PageTabsProps = {
  /** The name of the group, for a screen reader. */
  label: string
  tabs: { path: string; name: ReactNode; count?: number }[]
  /** On the right, unless `isWide`: on a phone, it is then under them. */
  children?: ReactNode
  isWide?: boolean
}

/** Tabs that are pages: each one has its address. Its number is only written when there is one. */
export function PageTabs({
  label,
  tabs,
  children,
  isWide = false,
}: PageTabsProps) {
  const { i18n } = useTranslation()
  // On a phone, five of them only fit when they are closer, and without their numbers.
  const areMany = tabs.length > 4

  // On the smallest ones, they scroll: the current one must be whole. The page itself stays there.
  const list = useRef<HTMLUListElement>(null)
  const { pathname } = useLocation()
  const numbers = tabs.map(({ count }) => count).join()
  useEffect(() => {
    const current = list.current?.querySelector('[aria-current="page"]')
    if (!list.current || !current) return
    const place = list.current.getBoundingClientRect()
    const { left, right } = current.getBoundingClientRect()
    if (right > place.right) list.current.scrollLeft += right - place.right
    if (left < place.left) list.current.scrollLeft -= place.left - left
  }, [pathname, numbers])

  return (
    <div
      className={cn(
        "flex justify-between gap-2 md:mb-5 md:items-end md:gap-6 md:border-b",
        isWide
          ? "mb-3.5 max-md:flex-col"
          : "-mx-4 mb-4 items-end border-b px-4 md:mx-0 md:px-0"
      )}
    >
      <nav
        aria-label={label}
        className={cn(
          "min-w-0",
          isWide && "max-md:-mx-4 max-md:border-b max-md:px-4"
        )}
      >
        <ul
          ref={list}
          className={cn(
            "flex [scrollbar-width:none] overflow-x-auto md:gap-7",
            areMany ? "gap-3.5" : "gap-5.5",
            isWide ? "md:-mb-px" : "-mb-px"
          )}
        >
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
                    <span
                      className={cn(
                        "ml-0.75 font-medium text-muted-foreground tabular-nums",
                        areMany && "max-md:hidden"
                      )}
                    >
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

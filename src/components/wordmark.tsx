import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { SITE_NAME } from "@/lib/site-name"
import { cn } from "@/lib/utils"

type WordmarkProps = {
  /** Only « WDAWT », on a computer too. */
  isShort?: boolean
  name?: typeof SITE_NAME
}

/** The logo and the name of the site, which lead to the home page. */
export function Wordmark({ isShort = false, name = SITE_NAME }: WordmarkProps) {
  const { t } = useTranslation()

  return (
    <Link
      to="/"
      aria-label={t("nav.home")}
      className="inline-flex min-h-11 items-center gap-2 text-lg font-bold tracking-[-0.015em] whitespace-nowrap md:gap-2.5"
    >
      <Logo />
      {!isShort && <span className="max-md:hidden">{name.long}</span>}
      {/* The smallest phones only have room for the logo. */}
      <span className={cn("max-[359px]:hidden", !isShort && "md:hidden")}>
        {name.short}
      </span>
    </Link>
  )
}

/** The same drawing as public/logo.svg, with the colours of the theme. */
function Logo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0">
      <g transform="rotate(45 12 12)">
        <path
          className="fill-primary"
          d="M6.6 11.3V7a5.4 5.4 0 0 1 10.8 0v4.3z"
        />
        <path
          className="fill-pill-soft"
          d="M6.6 12.7V17a5.4 5.4 0 0 0 10.8 0v-4.3z"
        />
      </g>
    </svg>
  )
}

import { PlusIcon } from "lucide-react"
import { Link, type LinkProps } from "react-router"

import { LargeHoursRack } from "@/components/hours-rack"
import { buttonVariants } from "@/components/ui/button"

type EmptyDayProps = {
  title: string
  text: string
  link: LinkProps
  /** What the link says. */
  children: string
}

/** Twenty-four empty hours, and what to do first. */
export function EmptyDay({ title, text, link, children }: EmptyDayProps) {
  return (
    <div className="grid justify-items-start gap-5">
      <LargeHoursRack times={[]} />
      <div>
        <h2 className="text-xl font-strong">{title}</h2>
        <p className="mt-1.5 max-w-[56ch] text-muted-foreground">{text}</p>
      </div>
      <Link {...link} className={buttonVariants()}>
        <PlusIcon />
        {children}
      </Link>
    </div>
  )
}

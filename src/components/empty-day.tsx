import { PlusIcon } from "lucide-react"
import { Link, type LinkProps } from "react-router"

import { LargeHoursRack } from "@/components/hours-rack"
import { buttonVariants } from "@/components/ui/button"

type EmptyDayProps = {
  title: string
  text: string
  /** What can be done first. */
  steps: { label: string; link: LinkProps }[]
}

/** Twenty-four empty hours, and what to do first. */
export function EmptyDay({ title, text, steps }: EmptyDayProps) {
  return (
    <div className="grid justify-items-start gap-5">
      <LargeHoursRack times={[]} />
      <div>
        <h2 className="text-xl font-strong">{title}</h2>
        <p className="mt-1.5 max-w-[56ch] text-muted-foreground">{text}</p>
      </div>
      <div className="flex flex-wrap gap-2.5 max-md:*:flex-auto">
        {steps.map(({ label, link }, index) => (
          <Link
            key={label}
            {...link}
            className={buttonVariants({
              variant: index === 0 ? "default" : "outline",
            })}
          >
            <PlusIcon />
            {label}
          </Link>
        ))}
      </div>
    </div>
  )
}

import {
  ArrowDownIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
} from "lucide-react"
import { useId, useState } from "react"
import { useTranslation } from "react-i18next"

import { Button, buttonVariants } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { showToast } from "@/components/ui/toast"
import type { calendarLinks } from "@/lib/calendar"
import { useCopy } from "@/lib/use-copy"
import { cn } from "@/lib/utils"

type CalendarHelpProps = {
  links: ReturnType<typeof calendarLinks>
  /** Without one, there is nothing to put in a file. */
  hasEvent: boolean
}

/** For a calendar that the page did not open: its address to copy, and a file. */
export function CalendarHelp({ links, hasEvent }: CalendarHelpProps) {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)
  const { isCopied, copy } = useCopy(links.address)
  const id = useId()

  return (
    <div className="grid justify-items-start gap-2">
      <Button
        variant="link"
        size="sm"
        aria-expanded={isOpen}
        aria-controls={isOpen ? id : undefined}
        onClick={() => setIsOpen(!isOpen)}
        className="-ml-2.5"
      >
        {t("calendar.notWorking")}
        <span className={cn("grid", isOpen && "rotate-180")}>
          <ChevronDownIcon className="size-3.75" />
        </span>
      </Button>
      {isOpen && (
        <div
          id={id}
          className="grid w-full gap-5 rounded-panel border bg-card p-4 md:p-5"
        >
          <Field label={t("calendar.address")} hint={t("calendar.addressHint")}>
            <div className="flex gap-2.5">
              <Input
                readOnly
                value={links.address}
                className="flex-1 text-ellipsis"
              />
              <Button variant="outline" onClick={() => void copy()}>
                {isCopied ? <CheckIcon /> : <CopyIcon />}
                {t(isCopied ? "calendar.copied" : "calendar.copy")}
              </Button>
              <span role="status" className="sr-only">
                {isCopied && t("calendar.copied")}
              </span>
            </div>
          </Field>
          {hasEvent && (
            <div className="flex items-center justify-between gap-x-5 gap-y-3.5 border-t pt-5 max-md:grid max-md:justify-stretch">
              <div>
                <b>{t("calendar.file")}</b>
                <p className="text-sm text-muted-foreground">
                  {t("calendar.fileText")}
                </p>
              </div>
              <a
                href={links.file}
                onClick={() => showToast(t("calendar.downloaded"))}
                className={buttonVariants({ variant: "outline" })}
              >
                <ArrowDownIcon />
                {t("calendar.download")}
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

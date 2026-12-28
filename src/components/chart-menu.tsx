import {
  ChartLineIcon,
  CopyIcon,
  EllipsisIcon,
  SlidersHorizontalIcon,
  Table2Icon,
  Trash2Icon,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { chartLink } from "@/lib/opened"
import { cn } from "@/lib/utils"

/** The two buttons of a chart, for the focus to come back to them. */
export const setUpId = (id: string) => `chart-set-up-${id}`
export const moreId = (id: string) => `chart-more-${id}`

type ChartMenuProps = {
  id: string
  name: string
  isTable: boolean
  onTable: (isTable: boolean) => void
  onCopy: () => void
  onDelete: () => void
}

/** What its owner can do with a chart, on the right of its name. */
export function ChartMenu({
  id,
  name,
  isTable,
  onTable,
  onCopy,
  onDelete,
}: ChartMenuProps) {
  const { t } = useTranslation()

  return (
    <>
      <Link
        {...chartLink(id)}
        id={setUpId(id)}
        title={t("chart.setUp")}
        aria-label={t("chart.setUpOf", { name })}
        className={buttonClassName}
      >
        <SlidersHorizontalIcon />
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger
          id={moreId(id)}
          title={t("chart.more")}
          aria-label={t("chart.moreOf", { name })}
          className={buttonClassName}
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        {/* The tabs above make the button fall on half a pixel. */}
        <DropdownMenuContent
          align="end"
          sideOffset={4}
          className="mt-[-0.5px] w-53.5 max-md:mt-0.5"
        >
          <DropdownMenuItem onClick={() => onTable(!isTable)}>
            {isTable ? <ChartLineIcon /> : <Table2Icon />}
            {t(isTable ? "chart.showChart" : "chart.showFigures")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onCopy}>
            <CopyIcon />
            {t("common.duplicate")}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onDelete}>
            <Trash2Icon />
            {t("common.delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}

const buttonClassName = cn(
  buttonVariants({ variant: "ghost", size: "icon" }),
  "-mt-1 size-10 text-muted-foreground [&_svg]:size-4.5"
)

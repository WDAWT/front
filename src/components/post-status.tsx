import {
  BanIcon,
  CheckIcon,
  ClockIcon,
  HammerIcon,
  type LucideIcon,
} from "lucide-react"
import type { ComponentProps } from "react"
import { useTranslation } from "react-i18next"

import type { Post, Status } from "@/api/feedback"
import { Chip } from "@/components/ui/chip"
import { statusKey } from "@/lib/feedback"

const LOOKS: Record<
  Status,
  { Icon: LucideIcon; variant: ComponentProps<typeof Chip>["variant"] }
> = {
  pending: { Icon: ClockIcon, variant: "muted" },
  in_progress: { Icon: HammerIcon, variant: "warning" },
  done: { Icon: CheckIcon, variant: "default" },
  declined: { Icon: BanIcon, variant: "outline" },
}

export function PostStatus({
  post: { status, category },
}: {
  post: Pick<Post, "status" | "category">
}) {
  const { t } = useTranslation()
  const { Icon, variant } = LOOKS[status]

  return (
    <Chip variant={variant}>
      <Icon />
      {t(statusKey(status, category))}
    </Chip>
  )
}

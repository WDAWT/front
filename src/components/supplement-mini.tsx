import { SupplementPhoto } from "@/components/supplement-photo"
import { cn } from "@/lib/utils"

const SIZES = {
  default: "size-8 rounded-photo",
  sm: "size-7 rounded-[7px]",
  xs: "size-6.5 rounded-lg",
}

type SupplementMiniProps = {
  url: string | null
  size?: keyof typeof SIZES
}

/** The picture of a supplement on one line. Its name is always written too. */
export function SupplementMini({ url, size = "default" }: SupplementMiniProps) {
  return (
    <SupplementPhoto
      url={url}
      className={cn("shrink-0", SIZES[size])}
      iconClassName="stroke-[1.5]"
    />
  )
}

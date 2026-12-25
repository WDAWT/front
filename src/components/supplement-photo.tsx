import { PillBottleIcon } from "@/components/pill-bottle-icon"
import { cn } from "@/lib/utils"

type SupplementPhotoProps = {
  url: string | null
  className?: string
  iconClassName?: string
}

/** The name is always written beside it. */
export function SupplementPhoto({
  url,
  className,
  iconClassName,
}: SupplementPhotoProps) {
  return (
    <span
      className={cn(
        "relative grid place-items-center overflow-hidden bg-muted text-muted-foreground",
        className
      )}
    >
      {url ? (
        <img
          src={url}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <PillBottleIcon className={iconClassName} />
      )}
    </span>
  )
}

import { CapsulePattern } from "@/components/capsule-pattern"
import { cn } from "@/lib/utils"

const NO_COVER =
  "42 34 24 43 34 42 23 34 42 43 24 43 32 24 42 34 24 43 24 42 34 42 43 24 32 42 34 24 43 42 34 24 23 43"

type CoverProps = {
  /** Nothing while it loads: the place stays empty. */
  user?: { background_url: string | null }
  /** Its height and its corners. */
  className: string
}

/** The picture behind a profile, or the capsules of the site. */
export function Cover({ user, className }: CoverProps) {
  return (
    <div className={cn("overflow-hidden bg-muted", className)}>
      {user?.background_url && (
        <img
          src={user.background_url}
          alt=""
          className="size-full object-cover"
        />
      )}
      {user && !user.background_url && (
        <CapsulePattern
          pairs={NO_COVER}
          className="auto-rows-[132px] grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-x-3 gap-y-4 px-3"
          capsuleClassName="-mt-10 h-33"
        />
      )}
    </div>
  )
}

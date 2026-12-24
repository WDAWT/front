import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar"

import { cn } from "@/lib/utils"

type AvatarProps = {
  /** Nothing while it loads: the circle stays empty. */
  user?: { username: string; avatar_url: string | null }
  className?: string
}

/** The picture, or the first letter of the username. The name is always written beside it. */
export function Avatar({ user, className }: AvatarProps) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      aria-hidden="true"
      className={cn(
        "grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-accent font-strong text-accent-foreground select-none",
        className
      )}
    >
      {user?.avatar_url && (
        <AvatarPrimitive.Image
          src={user.avatar_url}
          alt=""
          className="size-full object-cover"
        />
      )}
      {/* The letter does not flash before a picture, but replaces one that does not come. */}
      <AvatarPrimitive.Fallback delay={user?.avatar_url ? 1_000 : undefined}>
        {user && firstLetter(user.username)}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  )
}

function firstLetter(username: string): string {
  return [...username][0].toUpperCase()
}

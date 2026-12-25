import type { ComponentProps } from "react"

import { ProfileHead } from "@/components/profile-head"
import { SupplementCardSkeleton } from "@/components/supplement-card"

const className =
  "grid gap-3.5 md:grid-cols-[repeat(auto-fill,minmax(340px,1fr))] *:min-w-0"

/** The cards of a profile, each in its `<li>`. */
export function ProfileGrid(props: Omit<ComponentProps<"ul">, "className">) {
  return <ul className={className} {...props} />
}

/** A whole profile, while it loads. */
export function ProfileSkeleton() {
  return (
    <div aria-hidden="true">
      <ProfileHead />
      <div className={className}>
        {[0, 1, 2].map((index) => (
          <SupplementCardSkeleton key={index} />
        ))}
      </div>
    </div>
  )
}

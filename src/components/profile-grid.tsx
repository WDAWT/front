import type { ReactNode } from "react"

import { isNotFound } from "@/api/members"
import { LoadError } from "@/components/load-error"

const className =
  "grid gap-3.5 md:grid-cols-[repeat(auto-fill,minmax(340px,1fr))] *:min-w-0"

type ProfileGridProps<Item> = {
  /** Asks the API for what the tab holds. */
  query: {
    data: Item[] | undefined
    error: Error | null
    refetch: () => Promise<unknown>
  }
  /** We have to know something else first. */
  isWaiting?: boolean
  /** The shape of a card, while they load. */
  skeleton: ReactNode
  /** The card that adds one. */
  first?: ReactNode
  /** What takes the place of the cards when there is none. */
  empty?: ReactNode
  children: (item: Item) => ReactNode
}

/** The cards of one tab of a profile. */
export function ProfileGrid<Item extends { id: string }>({
  query,
  isWaiting,
  skeleton,
  first,
  empty,
  children,
}: ProfileGridProps<Item>) {
  // Nobody has this address: the page of the profile is about to say so.
  const error = isNotFound(query.error) ? null : query.error
  const alert = error && (
    <LoadError
      error={error}
      onRetry={() => void query.refetch()}
      className="mb-7"
    />
  )

  if (!query.data || isWaiting) {
    return (
      alert ?? (
        <div aria-hidden="true" className={className}>
          {[0, 1, 2].map((index) => (
            <div key={index}>{skeleton}</div>
          ))}
        </div>
      )
    )
  }
  return (
    <>
      {alert}
      {query.data.length === 0 && empty ? (
        empty
      ) : (
        <ul className={className}>
          {first && <li>{first}</li>}
          {query.data.map((item) => (
            <li key={item.id}>{children(item)}</li>
          ))}
        </ul>
      )}
    </>
  )
}

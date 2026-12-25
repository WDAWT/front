import { cn } from "@/lib/utils"

const COLOURS: Record<string, string> = {
  1: "bg-art-1",
  2: "bg-art-2",
  3: "bg-art-3",
  4: "bg-art-4",
  5: "bg-art-5",
}

type CapsulePatternProps = {
  /** One capsule for each pair of digits: `12` is the first colour above the second one. */
  pairs: string
  className?: string
  capsuleClassName?: string
}

export function CapsulePattern({
  pairs,
  className,
  capsuleClassName,
}: CapsulePatternProps) {
  return (
    <div aria-hidden="true" className={cn("grid", className)}>
      {pairs.split(" ").map((pair, index) => (
        <span
          key={index}
          className={cn(
            "flex flex-col gap-1 overflow-hidden rounded-full",
            capsuleClassName
          )}
        >
          <i className={cn("flex-1", COLOURS[pair[0]])} />
          <i className={cn("flex-1", COLOURS[pair[1]])} />
        </span>
      ))}
    </div>
  )
}

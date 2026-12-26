import type { ReactNode } from "react"

/** The largest figure of a page: some calories, or some hours of sleep. */
export function Figure({ children }: { children: ReactNode }) {
  return (
    <b className="block text-[26px] leading-[1.2] font-bold tracking-[-0.02em] whitespace-nowrap tabular-nums">
      {children}
    </b>
  )
}

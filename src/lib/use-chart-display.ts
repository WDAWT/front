import { PERIODS } from "./chart"
import { useIsPhone } from "./use-is-phone"
import { useStored } from "./use-stored"

/** What the charts of a page are about. Each page remembers its own choices. */
export type ChartArea = "training" | "health"

const KEYS = {
  training: { period: "wdawt-chart-period", count: "wdawt-charts-on-screen" },
  health: {
    period: "wdawt-health-chart-period",
    count: "wdawt-health-charts-on-screen",
  },
} as const

/** How many charts can be on the screen at once. */
const ON_COMPUTER = [1, 2, 4, 6] as const
const ON_PHONE = [1, 2, 3] as const
type Count = (typeof ON_COMPUTER | typeof ON_PHONE)[number]
const COUNTS: readonly Count[] = [1, 2, 3, 4, 6]

/** The period of the charts that have none of their own. Only this browser remembers it. */
export const useChartPeriod = (area: ChartArea) =>
  useStored(KEYS[area].period, PERIODS, "12w")

/** The number of charts on the screen, with the ones to choose from. */
export function useChartCount(area: ChartArea) {
  const counts: readonly Count[] = useIsPhone() ? ON_PHONE : ON_COMPUTER
  const [asked, setAsked] = useStored(KEYS[area].count, COUNTS, 4)
  const count = counts.includes(asked) ? asked : counts === ON_PHONE ? 2 : 4
  return { count, counts, setCount: setAsked }
}

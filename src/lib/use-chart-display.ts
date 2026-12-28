import { PERIODS } from "./chart"
import { useIsPhone } from "./use-is-phone"
import { useStored } from "./use-stored"

/** How many charts can be on the screen at once. */
const ON_COMPUTER = [1, 2, 4, 6] as const
const ON_PHONE = [1, 2, 3] as const
type Count = (typeof ON_COMPUTER | typeof ON_PHONE)[number]
const COUNTS: readonly Count[] = [1, 2, 3, 4, 6]

/** The period of the charts that have none of their own. Only this browser remembers it. */
export const useChartPeriod = () =>
  useStored("wdawt-chart-period", PERIODS, "12w")

/** The number of charts on the screen, with the ones to choose from. */
export function useChartCount() {
  const counts: readonly Count[] = useIsPhone() ? ON_PHONE : ON_COMPUTER
  const [asked, setAsked] = useStored("wdawt-charts-on-screen", COUNTS, 4)
  const count = counts.includes(asked) ? asked : counts === ON_PHONE ? 2 : 4
  return { count, counts, setCount: setAsked }
}

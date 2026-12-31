import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { queryClient } from "@/lib/query-client"

import { api, dataOf } from "./client"
import type { components } from "./schema"

type HealthChart = components["schemas"]["HealthChartResponse"]
type Period = components["schemas"]["Period"]
type Settings = components["schemas"]["HealthChartSettingsRequest"]
type NewHealthChart = components["schemas"]["CreateHealthChartRequest"]

/** What the charts of your health entries draw. An entry that changes makes them old. */
export const MY_HEALTH_CHARTS = ["my-health-charts"]
const LIST_KEY = [...MY_HEALTH_CHARTS, "list"]

/**
 * All of them with their figures, in their order: one request for the page. The period is for those
 * that have none of their own.
 */
export function useMyHealthCharts(period: Period) {
  return useQuery({
    queryKey: [...LIST_KEY, period],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/users/me/health-charts", {
          params: { query: { period } },
          signal,
        })
      ),
    // The others stay while the new period loads.
    placeholderData: keepPreviousData,
  })
}

/** What a chart would draw with these settings, without saving anything. */
export const healthChartData = (
  settings: Settings | undefined,
  period: Period
) => ({
  queryKey: [...MY_HEALTH_CHARTS, "data", settings, period],
  queryFn: ({ signal }: { signal: AbortSignal }) =>
    dataOf(
      api.POST("/api/v1/users/me/health-charts/preview", {
        params: { query: { period } },
        body: settings!,
        signal,
      })
    ),
})

/** To call when one of them changes. Never fails. */
export function refreshMyHealthCharts(): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: LIST_KEY })
}

export function addHealthChart(body: NewHealthChart) {
  return dataOf(api.POST("/api/v1/health-charts", { body }))
}

export function editHealthChart(id: string, body: NewHealthChart) {
  return dataOf(
    api.PATCH("/api/v1/health-charts/{chart_id}", { params: of(id), body })
  )
}

/** The same one, just after it. */
export async function copyHealthChart(
  id: string,
  body: NewHealthChart
): Promise<HealthChart> {
  const copy = await addHealthChart(body)
  try {
    // Another tab may have added one since the page has them.
    const charts = await dataOf(api.GET("/api/v1/users/me/health-charts"))
    const ids = charts.map(({ id }) => id).filter((id) => id !== copy.id)
    await reorderHealthCharts(ids.toSpliced(ids.indexOf(id) + 1, 0, copy.id))
  } catch {
    // It is there, after all the others.
  }
  return copy
}

/** All of them, each one once. */
export function reorderHealthCharts(chartIds: string[]) {
  return dataOf(
    api.PUT("/api/v1/users/me/health-charts/order", {
      body: { chart_ids: chartIds },
    })
  )
}

/** The health entries stay. */
export function deleteHealthChart(id: string) {
  return dataOf(
    api.DELETE("/api/v1/health-charts/{chart_id}", { params: of(id) })
  )
}

function of(id: string) {
  return { path: { chart_id: id } }
}

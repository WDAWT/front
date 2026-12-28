import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query"

import { queryClient } from "@/lib/query-client"

import { api, dataOf } from "./client"
import { MY_TRAINING } from "./my-training"
import type { components } from "./schema"

type Chart = components["schemas"]["ChartResponse"]
type Period = components["schemas"]["Period"]
type Settings = components["schemas"]["ChartSettingsRequest"]
type NewChart = components["schemas"]["CreateChartRequest"]

const QUERY_KEY = [...MY_TRAINING, "charts"]

/**
 * All of them with their figures, in their order: one request for the page. The period is for those
 * that have none of their own.
 */
export function useMyCharts(period: Period) {
  return useQuery({
    queryKey: [...QUERY_KEY, period],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/users/me/charts", {
          params: { query: { period } },
          signal,
        })
      ),
    // The others stay while the new period loads.
    placeholderData: keepPreviousData,
  })
}

/**
 * What a chart would draw with these settings, without saving anything. With a day, a chart of the
 * week shows the week of this day. Nothing without settings.
 */
export function useChartData(
  settings: Settings | undefined,
  period: Period,
  week?: string
) {
  return useQuery({
    ...chartData(settings, period, week),
    enabled: settings !== undefined,
    // The last drawing stays while the next one loads.
    placeholderData: keepPreviousData,
  })
}

/** The same, once. */
export function loadChartData(settings: Settings, period: Period) {
  return queryClient.fetchQuery(chartData(settings, period))
}

const chartData = (
  settings: Settings | undefined,
  period: Period,
  week?: string
) =>
  queryOptions({
    queryKey: [...MY_TRAINING, "chart-data", settings, period, week],
    queryFn: ({ signal }) =>
      dataOf(
        api.POST("/api/v1/users/me/charts/preview", {
          params: { query: { period, week } },
          body: settings!,
          signal,
        })
      ),
  })

/** To call when one of them changes. Never fails. */
export function refreshMyCharts(): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: QUERY_KEY })
}

export function addChart(body: NewChart) {
  return dataOf(api.POST("/api/v1/charts", { body }))
}

export function editChart(id: string, body: NewChart) {
  return dataOf(
    api.PATCH("/api/v1/charts/{chart_id}", { params: of(id), body })
  )
}

/** The same one, just after it. */
export async function copyChart(id: string, body: NewChart): Promise<Chart> {
  const copy = await addChart(body)
  try {
    // Another tab may have added one since the page has them.
    const charts = await dataOf(api.GET("/api/v1/users/me/charts"))
    const ids = charts.map(({ id }) => id).filter((id) => id !== copy.id)
    await reorderCharts(ids.toSpliced(ids.indexOf(id) + 1, 0, copy.id))
  } catch {
    // It is there, after all the others.
  }
  return copy
}

/** All of them, each one once. */
export function reorderCharts(chartIds: string[]) {
  return dataOf(
    api.PUT("/api/v1/users/me/charts/order", { body: { chart_ids: chartIds } })
  )
}

/** The validated workouts stay. */
export function deleteChart(id: string) {
  return dataOf(api.DELETE("/api/v1/charts/{chart_id}", { params: of(id) }))
}

function of(id: string) {
  return { path: { chart_id: id } }
}

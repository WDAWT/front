import {
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query"

import type { LastPerformances, WorkoutLog } from "@/lib/log"
import { queryClient } from "@/lib/query-client"

import { api, dataOf, isNotFound } from "./client"
import { MY_TRAINING } from "./my-training"
import type { components } from "./schema"

// A validated workout is private: nobody else can read it, not even an admin. Each one changes what
// comes after it, such as its records: `refreshMyTraining` goes after any change.

const LOGS_KEY = [...MY_TRAINING, "logs"]
const ONE_KEY = [...LOGS_KEY, "one"]
const PAGE_SIZE = 14

type LogsPage = components["schemas"]["WorkoutLogsPage"]

/** From the newest to the oldest, one page after the other: all of them, or those of this name. */
export function useMyWorkoutLogs(workoutName?: string) {
  return useInfiniteQuery({
    queryKey: [...LOGS_KEY, "list", workoutName ?? null],
    queryFn: ({ pageParam: offset, signal }): Promise<LogsPage> =>
      dataOf(
        api.GET("/api/v1/users/me/workout-logs", {
          params: {
            query: { limit: PAGE_SIZE, offset, workout_name: workoutName },
          },
          signal,
        })
      ),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.length * PAGE_SIZE
      return loaded < last.total ? loaded : undefined
    },
    select: ({ pages }) => {
      const logs = pages.flatMap((page) => page.items)
      const { total, workout_names } = pages.at(-1)!
      return {
        // A new one between two pages moves the others: one of them can come twice.
        items: [...new Map(logs.map((log) => [log.id, log])).values()],
        total,
        workoutNames: workout_names,
      }
    },
  })
}

/** The last time that this workout was validated, or `null`. */
export function useLastLog(workoutId: string | undefined) {
  return useQuery({
    enabled: workoutId !== undefined,
    queryKey: [...LOGS_KEY, "last", workoutId],
    queryFn: async ({ signal }) => {
      const { items } = await dataOf(
        api.GET("/api/v1/users/me/workout-logs", {
          params: { query: { limit: 1, workout_id: workoutId } },
          signal,
        })
      )
      return items[0] ?? null
    },
  })
}

/**
 * One of them, from its address. It is only asked for when none of these is the one. Nothing when it
 * does not exist, or belongs to someone else: the API does not say which.
 */
export function useWorkoutLog(id: string | null, known: WorkoutLog[]) {
  const mine = known.find((log) => log.id === id)
  const { data, error } = useQuery({
    enabled: id !== null && !mine,
    queryKey: [...ONE_KEY, id],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/workout-logs/{log_id}", { params: of(id!), signal })
      ),
  })
  if (mine) return { log: mine, error: null, isGone: false }
  return isNotFound(error)
    ? { log: undefined, error: null, isGone: true }
    : { log: data, error, isGone: false }
}

/** What the form starts from: that of a workout to validate, or of one that already is. */
export type Validated = { workoutId: string } | { logId: string }

/** The last time that each exercise was done, up to this day. The one before stays while it loads. */
export function useLastPerformances(what: Validated, until: string) {
  return useQuery({
    queryKey: [...LOGS_KEY, "before", what, until],
    queryFn: ({ signal }): Promise<LastPerformances> =>
      dataOf(
        "logId" in what
          ? api.GET("/api/v1/workout-logs/{log_id}/last-performances", {
              params: { ...of(what.logId), query: { until } },
              signal,
            })
          : api.GET("/api/v1/workouts/{workout_id}/last-performances", {
              params: {
                path: { workout_id: what.workoutId },
                query: { until },
              },
              signal,
            })
      ),
    placeholderData: keepPreviousData,
  })
}

/** The workout itself does not change. */
export async function validateWorkout(
  workoutId: string,
  body: components["schemas"]["ValidateWorkoutRequest"]
): Promise<WorkoutLog> {
  return known(
    await dataOf(
      api.POST("/api/v1/workouts/{workout_id}/logs", {
        params: { path: { workout_id: workoutId } },
        body,
      })
    )
  )
}

/** Only sends what changes. The tasks are one list. */
export async function editWorkoutLog(
  id: string,
  body: components["schemas"]["EditWorkoutLogRequest"]
): Promise<WorkoutLog> {
  return known(
    await dataOf(
      api.PATCH("/api/v1/workout-logs/{log_id}", { params: of(id), body })
    )
  )
}

export function deleteWorkoutLog(id: string) {
  return dataOf(api.DELETE("/api/v1/workout-logs/{log_id}", { params: of(id) }))
}

/** It opens at once, whatever the lists hold. */
function known(log: WorkoutLog): WorkoutLog {
  queryClient.setQueryData([...ONE_KEY, log.id], log)
  return log
}

function of(id: string) {
  return { path: { log_id: id } }
}

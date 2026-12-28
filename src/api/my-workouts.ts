import { useQuery } from "@tanstack/react-query"

import { queryClient } from "@/lib/query-client"

import { api, dataOf } from "./client"
import { refreshMyDietDays } from "./my-diet-days"
import { refreshMyTraining } from "./my-training"
import type { components } from "./schema"

const QUERY_KEY = ["my-workouts"]

/**
 * From the first created to the last.
 *
 * Without `subscribed`, a component that has no use for it yet does not load it. With `enabled`, it
 * would also stop its refresh.
 */
export function useMyWorkouts({ subscribed = true } = {}) {
  return useQuery({
    subscribed,
    queryKey: QUERY_KEY,
    queryFn: ({ signal }) =>
      dataOf(api.GET("/api/v1/users/me/workouts", { signal })),
  })
}

/**
 * To call when a workout changes, or one of its exercises. The days that hold it change with it.
 *
 * Never fails: without an answer, the page keeps what it shows.
 */
export async function refreshMyWorkouts(): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: QUERY_KEY,
      // Even when no page shows them: the next one must not open with the old ones.
      refetchType: "all",
    }),
    refreshMyDietDays(),
    refreshMyTraining(),
  ])
}

export function addWorkout(
  body: components["schemas"]["CreateWorkoutRequest"]
) {
  return dataOf(api.POST("/api/v1/workouts", { body }))
}

export function editWorkout(
  id: string,
  body: components["schemas"]["EditWorkoutRequest"]
) {
  return dataOf(
    api.PATCH("/api/v1/workouts/{workout_id}", { params: of(id), body })
  )
}

/** An admin can also delete those of others. */
export function deleteWorkout(id: string) {
  return dataOf(api.DELETE("/api/v1/workouts/{workout_id}", { params: of(id) }))
}

function of(id: string) {
  return { path: { workout_id: id } }
}

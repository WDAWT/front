import { useQuery } from "@tanstack/react-query"

import { api, dataOf } from "./client"
import { MY_TRAINING } from "./my-training"
import type { components } from "./schema"

const QUERY_KEY = [...MY_TRAINING, "exercises"]

/**
 * In the order of their names. When one of them changes, `refreshMyWorkouts` also refreshes this list.
 *
 * Without `subscribed`, what has no use for it yet does not load it.
 */
export function useMyExercises({ subscribed = true } = {}) {
  return useQuery({
    subscribed,
    queryKey: QUERY_KEY,
    queryFn: ({ signal }) =>
      dataOf(api.GET("/api/v1/users/me/exercises", { signal })),
  })
}

export function addExercise(
  body: components["schemas"]["CreateExerciseRequest"]
) {
  return dataOf(api.POST("/api/v1/exercises", { body }))
}

export function editExercise(
  id: string,
  body: components["schemas"]["EditExerciseRequest"]
) {
  return dataOf(
    api.PATCH("/api/v1/exercises/{exercise_id}", { params: of(id), body })
  )
}

/** Several at once. The others do not change. */
export function setMuscles(
  muscles: components["schemas"]["MuscleOfExercise"][]
) {
  return dataOf(
    api.PUT("/api/v1/users/me/exercises/muscles", { body: { muscles } })
  )
}

/** This one becomes the one that has this name, with what was done of it. */
export function mergeExercise(id: string, name: string) {
  return dataOf(
    api.POST("/api/v1/exercises/{exercise_id}/merge", {
      params: of(id),
      body: { name },
    })
  )
}

/** What was done of it stays in the history. */
export function deleteExercise(id: string) {
  return dataOf(
    api.DELETE("/api/v1/exercises/{exercise_id}", { params: of(id) })
  )
}

function of(id: string) {
  return { path: { exercise_id: id } }
}

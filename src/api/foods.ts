import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { queryClient } from "@/lib/query-client"

import { api, dataOf } from "./client"
import type { components } from "./schema"

export type Food = components["schemas"]["FoodResponse"]

const MINE = ["my-foods"]
const SEARCHES = ["food-search"]

/** Enough to still show some when a meal already holds the first ones. */
const RESULTS = 10

/** Those of the catalogue and of the member. Until they come, the ones of the last search stay. */
export function useFoodSearch(search: string, { enabled = true } = {}) {
  return useQuery({
    enabled,
    queryKey: [...SEARCHES, search],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/foods", {
          params: { query: { search, limit: RESULTS } },
          signal,
        })
      ),
    placeholderData: keepPreviousData,
  })
}

/** `subscribed`: as for the meals. */
export function useMyFoods({ subscribed = true } = {}) {
  return useQuery({
    subscribed,
    queryKey: MINE,
    queryFn: ({ signal }) =>
      dataOf(api.GET("/api/v1/users/me/foods", { signal })),
  })
}

/** To call after a change. Never fails: without an answer, the page keeps what it shows. */
export async function refreshMyFoods(): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: MINE }),
    // What was found may be gone, or have other values.
    queryClient.resetQueries({ queryKey: SEARCHES }),
  ])
}

export function addFood(body: components["schemas"]["CreateFoodRequest"]) {
  return dataOf(api.POST("/api/v1/foods", { body }))
}

export function editFood(
  id: string,
  body: components["schemas"]["EditFoodRequest"]
) {
  return dataOf(api.PATCH("/api/v1/foods/{food_id}", { params: of(id), body }))
}

export function deleteFood(id: string) {
  return dataOf(api.DELETE("/api/v1/foods/{food_id}", { params: of(id) }))
}

function of(id: string) {
  return { path: { food_id: id } }
}

import { queryClient } from "@/lib/query-client"

/** What comes from the exercises of the member: their list, their validated workouts, their charts. */
export const MY_TRAINING = ["my-training"]

/** To call when one of them changes: the others follow. Never fails. */
export function refreshMyTraining(): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: MY_TRAINING })
}

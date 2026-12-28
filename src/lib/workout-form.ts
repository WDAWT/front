import type { components } from "@/api/schema"

import type { ErrorKey } from "./errors"
import type { Task } from "./task"

type Workout = components["schemas"]["WorkoutResponse"]
type NewWorkout = components["schemas"]["CreateWorkoutRequest"]

/** What the form holds. Its tasks are already valid: each one has its own form. */
export type WorkoutFields = {
  name: string
  description: string
  tasks: Task[]
}

/** The limit of the API (src/domain/model/workout.py). */
export const MOST_TASKS = 50

/** The fields of a workout, or those of a new one. */
export function workoutFieldsOf(workout: Workout | undefined): WorkoutFields {
  return {
    name: workout?.name ?? "",
    description: workout?.description ?? "",
    tasks: workout?.tasks ?? [],
  }
}

/** What the API receives. The fields are valid. */
export function workoutOf(fields: WorkoutFields): NewWorkout {
  return {
    name: fields.name.trim(),
    description: fields.description.trim() || null,
    tasks: fields.tasks.map(({ exercises, ...task }) => ({
      ...task,
      // The API knows them by their name, and does not expect the rest.
      exercises: exercises.map(({ name, muscle, sets }) => ({
        name,
        muscle,
        sets,
      })),
    })),
  }
}

export function workoutProblem({
  tasks,
}: Pick<WorkoutFields, "tasks">): ErrorKey | undefined {
  if (tasks.length === 0) return "errors.empty_workout"
}

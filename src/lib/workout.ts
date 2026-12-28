import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { taskName, taskShort, type Task } from "./task"
import { shortList } from "./text"
import { timeText } from "./times"

type DietDay = components["schemas"]["DietDayResponse"]

/** « Développé couché, développé militaire, élévations latérales » */
export function exercisesText({ tasks }: { tasks: Task[] }): string {
  return shortList(
    tasks.flatMap(({ exercises }) => exercises.map(({ name }) => name))
  )
}

/** « 5 tâches » */
export function taskCount(tasks: Task[], { t }: I18n): string {
  return t("workout.taskCount", { count: tasks.length })
}

/** « 8 exercices ». One that comes back in another task counts again. */
export function exerciseCount(tasks: Task[], { t }: I18n): string {
  return t("workout.exerciseCount", {
    count: tasks.reduce((total, { exercises }) => total + exercises.length, 0),
  })
}

const MOST_ROWS = 5

/** The first tasks, on a card. */
export function taskRows(tasks: Task[], i18n: I18n) {
  return {
    rows: tasks.slice(0, MOST_ROWS).map((task) => ({
      name: taskName(task),
      figure: taskShort(task, i18n),
    })),
    others: Math.max(tasks.length - MOST_ROWS, 0),
  }
}

/** « Dans 2 journées : Journée ON, à 18:00 ; Samedi, à 10:00 » */
export function usedInText(
  days: Pick<DietDay, "name" | "workout">[],
  { t, language }: I18n
): string {
  return t("workout.usedIn", {
    count: days.length,
    days: days
      .map(({ name, workout }) =>
        workout
          ? t("day.at", { what: name, time: timeText(workout.time, language) })
          : name
      )
      .join(language === "fr" ? "\u00a0; " : "; "),
  })
}

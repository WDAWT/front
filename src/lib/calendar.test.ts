import { beforeEach, expect, test } from "vitest"

import type { MyCalendar } from "@/api/restock-emails"

import { calendarHint } from "./calendar"
import i18n from "./i18n"

const TODAY = "2026-12-24"
const CALENDAR: MyCalendar = {
  status: "not_added",
  read_at: null,
  file_day: null,
  event: { day: "2026-12-25", supplements: ["Zinc"] },
  token: "aZ09",
}

beforeEach(() => i18n.changeLanguage("fr"))

test.each<[Partial<MyCalendar>, string]>([
  [
    {},
    "Un rappel le jour où il faut racheter, dans Apple Calendrier ou Outlook.",
  ],
  [
    { status: "connected" },
    "Prochain rappel : vendredi 25 décembre. Il se met à jour tout seul.",
  ],
  [
    { status: "connected", event: null },
    "Pas de rappel pour l'instant. Il se met à jour tout seul.",
  ],
  // The calendar that is connected has the last word on the file.
  [
    { status: "connected", event: { day: TODAY, supplements: ["Zinc"] } },
    "Prochain rappel : jeudi 24 décembre. Il se met à jour tout seul.",
  ],
  // Nothing was bought since.
  [
    {
      status: "connected",
      event: { day: "2026-12-23", supplements: ["Zinc"] },
    },
    "Dernier rappel : mercredi 23 décembre. Il se met à jour tout seul.",
  ],
  [
    { status: "connected", event: null, file_day: "2026-12-25" },
    "Pas de rappel pour l'instant. Il se met à jour tout seul.",
  ],
  [
    { status: "file_added", file_day: "2026-12-25" },
    "Tu as ajouté le fichier du vendredi 25 décembre. Relie ton calendrier pour que la date suive tes achats.",
  ],
  [
    { status: "file_outdated", file_day: "2026-12-28" },
    "Tu as ajouté le fichier du lundi 28 décembre. Relie ton calendrier pour que la date suive tes achats.",
  ],
])("the settings say about %j: %s", (calendar, text) => {
  const hint = calendarHint({ ...CALENDAR, ...calendar }, TODAY, i18n)
  expect(hint.replace(/\u00a0/g, " ")).toBe(text)
})

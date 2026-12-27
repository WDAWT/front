import { beforeEach, expect, test } from "vitest"

import type { SharedCalendar } from "@/api/calendar"
import type { MyCalendar } from "@/api/restock-emails"

import { calendarHint, calendarLinks, whenRead, wrongDay } from "./calendar"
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

test("each calendar has its own link to the same address", () => {
  const links = calendarLinks(
    "https://api.wdawt.test",
    "aZ09_-x",
    "WDAWT : à racheter"
  )

  const address = "https://api.wdawt.test/calendars/aZ09_-x.ics"
  expect(links.address).toBe(address)
  expect(links.file).toBe("https://api.wdawt.test/calendars/aZ09_-x/event.ics")
  expect(links.apple).toBe("webcal://api.wdawt.test/calendars/aZ09_-x.ics")
  for (const [link, host] of [
    [links.outlook, "outlook.live.com"],
    [links.outlookWork, "outlook.office.com"],
  ]) {
    const { origin, pathname, search, searchParams } = new URL(link)
    expect(origin + pathname).toBe(`https://${host}/calendar/0/addfromweb`)
    expect(searchParams.get("url")).toBe(address)
    expect(searchParams.get("name")).toBe("WDAWT : à racheter")
    // Not everyone reads a « + » as a space.
    expect(search).not.toContain("+")
  }
})

test("what is typed in the address of the page stays in the token", () => {
  const { address, apple } = calendarLinks("http://api.test", "../a?b#c", "x")

  expect(new URL(address).pathname).toBe("/calendars/..%2Fa%3Fb%23c.ics")
  expect(apple).toBe("webcal://api.test/calendars/..%2Fa%3Fb%23c.ics")
})

test.each<[Partial<SharedCalendar>, string | undefined]>([
  [{ status: "file_outdated", file_day: "2026-12-30" }, "2026-12-30"],
  [{ status: "file_outdated", file_day: "2026-12-20" }, "2026-12-20"],
  // Nothing to buy any more: the old event only bothers until its day.
  [
    { status: "file_outdated", file_day: "2026-12-30", event: null },
    "2026-12-30",
  ],
  [{ status: "file_outdated", file_day: TODAY, event: null }, TODAY],
  [{ status: "file_outdated", file_day: "2026-12-23", event: null }, undefined],
  [{ status: "file_added", file_day: "2026-12-25" }, undefined],
  [{ status: "connected", file_day: "2026-12-30" }, undefined],
  [{}, undefined],
])("the wrong day of %j is %s", (calendar, day) => {
  const { status, read_at, file_day, event } = { ...CALENDAR, ...calendar }
  const shared = { status, read_at, file_day, event, language: "fr" } as const
  expect(wrongDay(shared, TODAY)).toBe(day)
})

test.each([
  [new Date(2026, 11, 24, 8, 12), "aujourd'hui à 08:12", "today at 8:12 AM"],
  [new Date(2026, 11, 23, 23, 50), "hier à 23:50", "yesterday at 11:50 PM"],
  [new Date(2026, 11, 22, 23, 50), "il y a 2 j", "2 days ago"],
  [new Date(2026, 11, 11, 9, 0), "il y a 13 j", "13 days ago"],
  // The clock of the server can be a little ahead.
  [new Date(2026, 11, 24, 14, 31), "aujourd'hui à 14:31", "today at 2:31 PM"],
])("a calendar read the list at %s: %s", async (moment, french, english) => {
  const text = () =>
    whenRead(
      moment.toISOString(),
      new Date(2026, 11, 24, 14, 30),
      i18n
    ).replace(/\u00a0/g, " ")
  expect(text()).toBe(french)
  await i18n.changeLanguage("en")
  expect(text()).toBe(english)
})

import { readFileSync, writeFileSync } from "node:fs"
import { basename } from "node:path"

import { expect, test, type Page } from "@playwright/test"

import demo from "../design/demo.json" with { type: "json" }
import { waitForOpening } from "../e2e/helpers.ts"
import { compare, type Area } from "./compare.ts"
import { textsInSystemFonts } from "./fonts.ts"

type Screen = {
  /** The name of its picture, which also tells its theme. */
  name: string
  path: string
  /** Shows the site to Camille instead of a visitor. */
  isMember?: boolean
  /** The way to the state of the picture. */
  prepare?: (page: Page) => Promise<void>
  /** How many pixels still differ a little. The reason is written beside it. */
  faint?: number
  /** Something that cannot be the same. The reason is written beside it. */
  leftOut?: Area[]
  /** What the API answers here, instead of `ANSWERS`. */
  answers?: Answers
}

type Answers = Record<string, { status?: number; json?: unknown }>

// The mockups round the drawings of these icons: a few pixels of their curves differ a little.
const LANGUAGES = 18
const ALERT = 5
/** Its foot is one stroke in the mockups, and two in Lucide. */
const MONITOR = 2
/** User, utensils, calendar, languages and log out. */
const MENU = 52
/** The house, and the icons under it: on a computer, the pencil falls between two tiles of Chromium. */
const HOUSE = 19
/** The top of this window falls between two pixels: one line of its shadow is 3 levels of 255 lighter. */
const SHADOW_LINE = 485
/** There, « Ma progression » moves the heart between two others. */
const HEART = 11
/** Utensils, calendar and pill. */
const CREATE = 10
/** The two kinds of a post: a bulb and an insect. */
const KINDS = 15
/** The sign of its status. */
const STATUS = 6
/** The arrows of the order. */
const ORDER = 7
// On a phone, the logo and the number of the bell fall on half a pixel: Chromium draws them in two ways.
const PHONE_LOGO = 7
const PHONE_NUMBER = 11
/** The vote and the status of a post fall between two tiles of Chromium. */
const PHONE_VOTE = 31
/** On half a pixel too: the votes and the pictures of some posts. */
const PHONE_POSTS = 58
/** The round letters of two members, on half a pixel too, and one corner of each card. */
const LETTERS = 54
const CARDS = 30
// Chromium smooths one or two pixels of a round corner in several ways.
const CORNERS = 16
/** At most one of them for each chart, and the logo. */
const CHART_CORNERS = 7
/** The icons of the menu of a chart fall on half a pixel. */
const CHART_MENU = 13
/** This page scrolls in a frame in its mockup: one pixel on a corner of each card and of the button. */
const FRAME = 8

// The icons under these sheets, in a table or in a line fall between two pixels, at the same place as in the
// mockups.
const FOOTER = 40
/** So does the drawing of a workout. */
const DUMBBELL = 9
/** And the one that adds a photo. */
const ADD_PHOTO = 3

const THEO = "/users/7fde8b5c-5cda-4901-b643-1a251a5c20b9"

/** This picture writes « C’est » with a curved apostrophe, and the texts of the site a straight one. */
const APOSTROPHE: Area = [854, 414, 882, 432]

/** The browser draws the parts of a date one by one: its second stroke falls one pixel aside. */
const slashOf = (top: number, left = 704): Area => [
  left,
  top,
  left + 8,
  top + 16,
]

/**
 * The latest days scroll sideways, so Chromium draws them apart, and with them the page around.
 * It moves the edges of a capsule and of a photo, in the mockup too when it is drawn again.
 */
const CAPSULE: Area = [252, 244, 262, 277]
const PHOTO: Area = [249, 2944, 326, 3021]

// These letters fall between two pixels. Opened again, the mockup draws them like the site.
/** The « q » of « boutique ». */
const shopLetter = (left: number, top: number): Area => [
  left,
  top,
  left + 8,
  top + 10,
]

/**
 * The day of a workout that is validated: these mockups show the field of the browser as it is. The
 * site draws every date like the one of a purchase, with its own calendar.
 */
const DONE_ON: Area = [380, 125, 570, 170]
const PHONE_DONE_ON: Area = [9, 92, 372, 134]

const stockOf = (index: number) =>
  `/me?supplement=${demo.mySupplements[index].id}&tab=stock`

/** What the API answers when it is added. */
const PROBIOTICS = {
  ...demo.mySupplements[0],
  id: "0d7f4f0e-6a0d-4a3e-9d3b-0a4c7c1f7a11",
  name: "Probiotiques",
  strength: null,
  dose_amount: 1,
  dose_unit: "capsule",
  intakes_per_day: 2,
  weekdays: ["monday", "tuesday", "wednesday", "thursday", "friday"],
  image_url: null,
  estimated_stock: null,
  runs_out_on: null,
}

/** Someone who only added supplements. */
const NOTHING_TO_EAT = { meals_count: 0, diet_days_count: 0 }
const NO_HEALTH = {
  "/users/me/health-entries": { json: { items: [], total: 0 } },
}

const NO_LOGS = { json: { items: [], total: 0, workout_names: [] } }

/** Someone who has just signed up. */
const NEW_MEMBER = {
  "/users/me": {
    json: {
      ...demo.me,
      ...NOTHING_TO_EAT,
      supplements_count: 0,
      avatar_url: null,
      background_url: null,
      restock_reminders_enabled: false,
    },
  },
  "/users/me/supplements": { json: [] },
  "/notifications": { json: { items: [], total: 0, unread: 0 } },
  "/users/me/meals": { json: [] },
  "/users/me/foods": { json: [] },
  "/users/me/workouts": { json: [] },
  "/users/me/exercises": { json: [] },
  "/users/me/diet-days": { json: [] },
  "/users/me/workout-logs": NO_LOGS,
  "/users/me/charts": { json: [] },
  "/users/me/health-charts": { json: [] },
  ...NO_HEALTH,
}

/** Someone who has not opened the link of the first e-mail yet. */
const UNCONFIRMED = {
  "/users/me": { json: { ...demo.me, email_verified: false } },
}

/** The restock e-mails in one of their states. */
const restock = (state: keyof typeof demo.restockEmails) => ({
  "/users/me/restock-emails": { json: demo.restockEmails[state] },
})

/** What the page of the calendar asks, without logging in. */
const CALENDAR_CALL = `/calendars/${demo.restockEmails.on.calendar.token}`
const calendar = (state: keyof typeof demo.calendars) => ({
  [CALENDAR_CALL]: { json: demo.calendars[state] },
})

/** The links of the e-mails. */
const CALENDAR = `/calendar#token=${demo.restockEmails.on.calendar.token}`
const RESET = "/reset-password#token=demo"
const CONFIRM = "/confirm-email#token=demo"
const LINK_OVER = { status: 422, json: { code: "invalid_link" } }

type Category = keyof typeof demo.feedback
const POSTS = Object.values(demo.feedback).flat()
/** By its title, in the address of the tab where it is. */
const postAt = (category: Category, title: string, action = "post") => {
  const { id } = demo.feedback[category].find((post) => post.title === title)!
  return `/feedback${category === "bug" ? "/bugs" : ""}?${action}=${id}`
}
const MY_IDEA = "Planifier ma semaine"

const ADMIN = {
  "/users/me": { json: { ...demo.me, roles: ["user", "admin"] } },
}

/** Three days hold this meal. */
const CHICKEN = "Poulet, riz et haricots verts"
const MY_MEALS = demo.meals[demo.me.id as keyof typeof demo.meals]
const MY_DAYS = demo.dietDays[demo.me.id as keyof typeof demo.dietDays]
const MY_WORKOUTS = demo.workouts[demo.me.id as keyof typeof demo.workouts]
const THEO_WORKOUTS =
  demo.workouts[THEO.split("/")[2] as keyof typeof demo.workouts]
/** By its name, in the address of the page of its owner. */
const workoutAt = (name: string, action = "workout") =>
  `/me/workouts?${action}=${MY_WORKOUTS.find((workout) => workout.name === name)!.id}`
const PUSH = workoutAt("Push", "edit")
const LEG_DAY = MY_DAYS.find(({ kind }) => kind === "training")!
const CHICKEN_ID = MY_MEALS.find(({ name }) => name === CHICKEN)!.id
/** Two eggs and half an avocado: this meal has foods that are counted. */
const EGGS_ID = MY_MEALS.find(({ name }) => name.startsWith("Œufs"))!.id
/** The one whose meal is open above it. */
const MEAL_DAY = MY_DAYS.find(({ meals }) =>
  meals.some(({ meal }) => meal.id === CHICKEN_ID)
)!
/** Camille deleted this workout: its day only keeps the time. */
const NO_PUSH = {
  "/users/me/workouts": {
    json: MY_WORKOUTS.filter(({ name }) => name !== "Push"),
  },
  "/users/me/diet-days": {
    json: MY_DAYS.map((day) =>
      day.workout?.workout.name === "Push"
        ? { ...day, workout: { ...day.workout, workout: null } }
        : day
    ),
  },
}
const CHICKEN_COPY = {
  ...MY_MEALS.find(({ name }) => name === CHICKEN)!,
  id: "4f0c1c52-6e2e-4a0b-9d1d-3f6b2c1f7a90",
  name: `${CHICKEN} (copie)`,
}

/** Those of a member, from the newest to the oldest. Nothing when they are private. */
const ENTRIES = demo.healthEntries
type Entry = NonNullable<(typeof ENTRIES)[keyof typeof ENTRIES]>[number]
const entriesOf = (id: string) =>
  ENTRIES[id as keyof typeof ENTRIES] as Entry[] | null
const MY_ENTRIES = entriesOf(demo.me.id)!
const THEO_ENTRIES = entriesOf(THEO.split("/")[2])!
/** She keeps hers private. */
const SARAH = demo.users.items.find(({ username }) => username === "Sarah")!.id

/** Today and the six days before, or this week and the one before, for someone who wrote these. */
function periodsWith(entries: Entry[], period: "day" | "week" = "day") {
  const starts =
    period === "week"
      ? ["2026-12-21", "2026-12-14"]
      : [24, 23, 22, 21, 20, 19, 18].map((day) => `2026-12-${day}`)
  const items = starts.map((starts_on) => ({
    starts_on,
    entry:
      entries.find(
        (entry) => entry.period === period && entry.starts_on === starts_on
      ) ?? null,
  }))
  return { json: { period, items } }
}

/** She has just filled in the one of today, like yesterday. */
const FILLED = {
  "/users/me/health-periods": periodsWith([
    { ...MY_ENTRIES[0], id: "today", starts_on: demo.today },
    ...MY_ENTRIES,
  ]),
}

/** In the address of the page of its owner. */
function entryAt(entries: Entry[], starts_on: string, action = "entry") {
  const { id, owner_id } = entries.find(
    (entry) => entry.starts_on === starts_on
  )!
  const profile = owner_id === demo.me.id ? "/me" : `/users/${owner_id}`
  return `${profile}/health?${action}=${id}`
}

/** An entry a week. */
const WEEKLY = {
  "/users/me": { json: { ...demo.me, health_frequency: "weekly" } },
  "/users/me/health-periods": periodsWith(MY_ENTRIES, "week"),
}

const LOGS = demo.workoutLogs
/** The one of December 17, with five records. */
const LATEST_PUSH = LOGS.latest.items.find(
  ({ workout_name }) => workout_name === "Push"
)!
/** In the address of the history. */
const logAt = ({ id }: { id: string }, action = "log") =>
  `/me/progress/history?${action}=${id}`
/** The workout of the day on screen was validated today. */
const DONE_TODAY = {
  "/users/me/workout-logs": {
    json: { ...LOGS.latest, items: [LOGS.today], total: LOGS.latest.total + 1 },
  },
}
const PLANNED: Record<number, number> = { 12: 10, 15: 15 }
/** This picture shows its program before it had ranges. */
const PUSH_WITHOUT_RANGE = {
  "/users/me/workouts": {
    json: MY_WORKOUTS.map((workout) => ({
      ...workout,
      tasks: workout.tasks.map((task) => ({
        ...task,
        exercises: task.exercises.map((exercise) => ({
          ...exercise,
          sets: exercise.sets.map((set) => ({
            ...set,
            reps: set.reps_max === null ? set.reps : PLANNED[set.reps_max],
            reps_max: null,
          })),
        })),
      })),
    })),
  },
}

const PRIVATE = {
  "/users/me": { json: { ...demo.me, health_shared: false } },
}

const CHARTS = demo.charts.twelveWeeks
const PROGRESS = "/me/progress"
const setUp = (index: number) => `${PROGRESS}?chart=${CHARTS[index].id}`
const charts = (json: unknown[]) => ({ "/users/me/charts": { json } })
/** What the form of a chart, or another week, draws. */
const preview = (name: keyof typeof demo.chartPreviews) => ({
  "/users/me/charts/preview": { json: demo.chartPreviews[name] },
})
const HEALTH_CHARTS = demo.healthCharts
const HEALTH_STATS = "/me/health/stats"
const setUpHealth = (index: number) =>
  `${HEALTH_STATS}?chart=${HEALTH_CHARTS[index].id}`
const healthCharts = (json: unknown[]) => ({
  "/users/me/health-charts": { json },
})
const healthPreview = (name: keyof typeof demo.healthChartPreviews) => ({
  "/users/me/health-charts/preview": { json: demo.healthChartPreviews[name] },
})
/** Just after the update: nobody said yet which muscle an exercise works. */
const NO_MUSCLE = {
  "/users/me/exercises": { json: demo.exercises.withoutMuscles },
  ...charts(
    CHARTS.slice(0, 4).map((chart) =>
      chart.data.week ? demo.charts.volumeWithoutMuscles : chart
    )
  ),
}

const SCREENS: Screen[] = [
  {
    name: "login-light",
    path: "/login",
    prepare: fillLogIn,
    faint: LANGUAGES,
  },
  {
    name: "login-dark",
    path: "/login",
    prepare: fillLogIn,
    faint: LANGUAGES,
  },
  {
    name: "mobile-login-light",
    path: "/login",
    prepare: fillLogIn,
    faint: LANGUAGES,
  },
  {
    name: "login-error-light",
    path: "/login",
    prepare: failToLogIn,
    faint: LANGUAGES,
  },
  {
    name: "register-dark",
    path: "/register",
    prepare: fillSignUp,
    faint: LANGUAGES,
  },
  {
    name: "register-errors-light",
    path: "/register",
    prepare: failToSignUp,
    faint: LANGUAGES + ALERT,
  },
  {
    name: "forgotten-password-light",
    path: "/login",
    prepare: forgetPassword,
    faint: LANGUAGES,
  },
  {
    name: "forgotten-password-dark",
    path: "/login",
    prepare: forgetPassword,
    faint: LANGUAGES,
  },
  {
    name: "forgotten-password-english-light",
    path: "/forgotten-password",
    prepare: fillEmailInEnglish,
    faint: LANGUAGES,
  },
  {
    name: "forgotten-password-limit-light",
    path: "/login",
    prepare: reachLimit,
    faint: LANGUAGES,
    answers: {
      "/auth/forgotten-password": {
        status: 429,
        json: { code: "email_quota_reached" },
      },
    },
  },
  {
    name: "forgotten-password-sent-light",
    path: "/login",
    prepare: askForLink,
    faint: LANGUAGES,
  },
  {
    name: "mobile-forgotten-password-light",
    path: "/login",
    prepare: forgetPassword,
    faint: LANGUAGES,
  },
  {
    name: "mobile-forgotten-password-sent-light",
    path: "/login",
    prepare: askForLink,
    faint: LANGUAGES,
  },
  {
    name: "reset-password-light",
    path: RESET,
    prepare: fillNewPassword,
    faint: LANGUAGES,
  },
  {
    name: "mobile-reset-password-dark",
    path: RESET,
    prepare: fillNewPassword,
    faint: LANGUAGES,
  },
  {
    name: "reset-password-expired-light",
    path: RESET,
    prepare: changePassword,
    faint: LANGUAGES,
    answers: { "/auth/reset-password": LINK_OVER },
  },
  {
    name: "login-password-changed-light",
    path: RESET,
    prepare: async (page) => {
      await changePassword(page)
      await fillLogIn(page)
    },
    faint: LANGUAGES,
  },
  {
    name: "confirm-email-light",
    path: CONFIRM,
    faint: LANGUAGES,
  },
  {
    name: "confirm-email-done-light",
    path: CONFIRM,
    prepare: confirmEmail,
    faint: LANGUAGES,
  },
  {
    name: "confirm-email-expired-light",
    path: CONFIRM,
    prepare: confirmEmail,
    faint: LANGUAGES,
    answers: { "/auth/verify-email": LINK_OVER },
  },
  { name: "home-light", path: "/", isMember: true, faint: DUMBBELL },
  { name: "home-dark", path: "/", isMember: true, faint: DUMBBELL },
  {
    name: "home-training-light",
    path: "/",
    isMember: true,
    prepare: chooseLegDay,
    faint: DUMBBELL,
  },
  {
    name: "home-first-light",
    path: "/",
    isMember: true,
    answers: {
      "/users/me": { json: { ...demo.me, ...NOTHING_TO_EAT } },
      "/users/me/workouts": { json: [] },
      "/users/me/diet-days": { json: [] },
      ...NO_HEALTH,
      "/users": {
        json: {
          ...demo.users,
          items: demo.users.items.map((user) =>
            user.id === demo.me.id ? { ...user, ...NOTHING_TO_EAT } : user
          ),
        },
      },
    },
  },
  { name: "home-visitor-light", path: "/", faint: LANGUAGES },
  {
    name: "home-create-light",
    path: "/",
    isMember: true,
    prepare: openCreate,
    // In the menu, and in the day.
    faint: CORNERS + CREATE + 2 * DUMBBELL,
  },
  {
    name: "mobile-home-light",
    path: "/",
    isMember: true,
    faint: PHONE_LOGO + PHONE_NUMBER + LETTERS + CARDS,
    leftOut: [CAPSULE, PHOTO],
  },
  {
    name: "mobile-home-dark",
    path: "/",
    isMember: true,
    faint: PHONE_LOGO + PHONE_NUMBER,
    leftOut: [CAPSULE, PHOTO],
  },
  {
    name: "mobile-home-training-dark",
    path: "/",
    isMember: true,
    prepare: chooseLegDay,
    faint: PHONE_LOGO + PHONE_NUMBER,
    leftOut: [CAPSULE, PHOTO],
  },
  {
    name: "home-health-light",
    path: "/",
    isMember: true,
    faint: CORNERS,
    answers: FILLED,
  },
  {
    name: "home-health-dark",
    path: "/",
    isMember: true,
    answers: FILLED,
    faint: DUMBBELL,
  },
  {
    name: "home-health-weekly-light",
    path: "/",
    isMember: true,
    faint: CORNERS,
    answers: WEEKLY,
  },
  {
    name: "mobile-home-health-light",
    path: "/",
    isMember: true,
    answers: FILLED,
    faint: PHONE_LOGO + PHONE_NUMBER + LETTERS + CARDS,
    leftOut: [CAPSULE, PHOTO],
  },
  {
    name: "home-unconfirmed-light",
    path: "/",
    isMember: true,
    faint: CORNERS,
    answers: UNCONFIRMED,
  },
  {
    name: "mobile-home-unconfirmed-light",
    path: "/",
    isMember: true,
    faint: PHONE_LOGO + PHONE_NUMBER,
    answers: UNCONFIRMED,
  },
  {
    name: "profile-menu-light",
    path: "/",
    isMember: true,
    prepare: openMenu,
    faint: MENU + HOUSE + HEART + CORNERS,
  },
  {
    name: "mobile-profile-menu-light",
    path: "/",
    isMember: true,
    prepare: openMenu,
    faint: MENU + CORNERS + PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "public-profile-light",
    path: THEO,
    isMember: true,
    faint: CORNERS,
  },
  {
    name: "public-profile-dark",
    path: THEO,
    isMember: true,
    faint: CORNERS,
  },
  {
    name: "mobile-public-profile-light",
    path: THEO,
    isMember: true,
    faint: CORNERS + PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "public-profile-admin-light",
    path: THEO,
    isMember: true,
    faint: CORNERS + FRAME,
    answers: {
      "/users/me": { json: { ...demo.me, roles: ["user", "admin"] } },
    },
  },
  {
    name: "public-meals-light",
    path: `${THEO}/meals`,
    isMember: true,
  },
  {
    name: "public-meals-dark",
    path: `${THEO}/meals`,
    isMember: true,
  },
  {
    name: "public-days-light",
    path: `${THEO}/days`,
    isMember: true,
  },
  {
    name: "mobile-public-days-light",
    path: `${THEO}/days`,
    isMember: true,
  },
  {
    name: "meal-public-light",
    path: `${THEO}/meals`,
    isMember: true,
    prepare: (page) => openCard(page, "Bol d'avoine au yaourt grec"),
    faint: CORNERS,
  },
  {
    name: "mobile-meal-public-light",
    path: `${THEO}/meals`,
    isMember: true,
    prepare: (page) => openCard(page, "Bol d'avoine au yaourt grec"),
    faint: CORNERS,
  },
  {
    name: "day-public-light",
    path: `${THEO}/days`,
    isMember: true,
    prepare: (page) => openCard(page, "Jour de muscu"),
    faint: CORNERS,
  },
  {
    name: "supplement-public-light",
    path: THEO,
    isMember: true,
    prepare: (page) => openCard(page, "Whey native chocolat"),
    faint: CORNERS,
    leftOut: [shopLetter(799, 614)],
  },
  {
    name: "supplement-public-dark",
    path: THEO,
    isMember: true,
    prepare: (page) => openCard(page, "Whey native chocolat"),
    faint: CORNERS,
    leftOut: [shopLetter(799, 614)],
  },
  {
    name: "mobile-supplement-public-dark",
    path: THEO,
    isMember: true,
    prepare: (page) => openCard(page, "Whey native chocolat"),
    faint: CORNERS,
    leftOut: [shopLetter(115, 742)],
  },
  { name: "my-profile-light", path: "/me", isMember: true },
  { name: "my-profile-dark", path: "/me", isMember: true },
  {
    name: "my-profile-english-light",
    path: "/me",
    isMember: true,
    prepare: openEnglishMenu,
    faint: MENU + HOUSE + HEART + CORNERS,
  },
  {
    name: "my-profile-empty-light",
    path: "/me",
    isMember: true,
    prepare: openNotifications,
    answers: NEW_MEMBER,
  },
  {
    name: "mobile-my-profile-light",
    path: "/me",
    isMember: true,
    faint: PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "mobile-my-profile-dark",
    path: "/me",
    isMember: true,
    faint: PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "supplement-mine-light",
    path: "/me",
    isMember: true,
    prepare: (page) => openCard(page, "Magnésium"),
    faint: CORNERS,
    leftOut: [shopLetter(799, 575)],
  },
  {
    name: "supplement-nutrition-light",
    path: "/me",
    isMember: true,
    prepare: (page) => openCard(page, "Whey native vanille"),
    faint: CORNERS,
    leftOut: [shopLetter(799, 575)],
  },
  {
    name: "supplement-add-light",
    path: "/me",
    isMember: true,
    prepare: fillSupplement,
    faint: CORNERS,
  },
  {
    name: "mobile-supplement-add-dark",
    path: "/me",
    isMember: true,
    prepare: fillSupplement,
    faint: ADD_PHOTO,
  },
  {
    name: "supplement-images-light",
    path: "/me",
    isMember: true,
    prepare: openImages,
    faint: CORNERS,
  },
  {
    name: "supplement-images-search-light",
    path: "/me",
    isMember: true,
    prepare: (page) => searchImage(page, "prot"),
    faint: CORNERS,
  },
  {
    name: "supplement-images-none-light",
    path: "/me",
    isMember: true,
    prepare: (page) => searchImage(page, "xylo"),
    faint: CORNERS,
  },
  {
    name: "mobile-supplement-images-dark",
    path: "/me",
    isMember: true,
    prepare: async (page) => {
      await openImages(page)
      await page.getByRole("button", { name: "Créatine" }).click()
      await seeImages(page)
    },
  },
  {
    name: "supplement-edit-dark",
    path: "/me",
    isMember: true,
    prepare: (page) => openEdit(page, "Magnésium"),
    faint: CORNERS,
  },
  {
    name: "supplement-edit-nutrition-light",
    path: "/me",
    isMember: true,
    prepare: (page) => openEdit(page, "Whey native vanille"),
    faint: CORNERS,
  },
  {
    name: "supplement-delete-light",
    path: "/me",
    isMember: true,
    prepare: (page) => askToDelete(page, "Whey native vanille"),
    faint: CORNERS,
    leftOut: [APOSTROPHE],
  },
  {
    name: "supplement-added-toast-light",
    path: "/me",
    isMember: true,
    prepare: addSupplement,
    faint: CORNERS,
    answers: {
      "/supplements": { status: 201, json: PROBIOTICS },
      "/users/me": { json: { ...demo.me, supplements_count: 8 } },
      "/users/me/supplements": { json: [...demo.mySupplements, PROBIOTICS] },
    },
  },
  {
    name: "supplement-stock-light",
    path: stockOf(0),
    isMember: true,
    prepare: waitForStock,
    faint: CORNERS + FOOTER,
    leftOut: [slashOf(459)],
  },
  {
    name: "supplement-stock-low-dark",
    path: stockOf(1),
    isMember: true,
    prepare: waitForStock,
    faint: CORNERS + FOOTER,
    leftOut: [slashOf(483)],
  },
  {
    name: "supplement-stock-first-light",
    path: stockOf(5),
    isMember: true,
    prepare: waitForStock,
    faint: CORNERS + FOOTER,
    leftOut: [slashOf(408)],
  },
  {
    name: "mobile-supplement-stock-low-light",
    path: stockOf(1),
    isMember: true,
    prepare: waitForStock,
    faint: CORNERS + FOOTER,
    leftOut: [slashOf(528, 68)],
  },
  {
    name: "notifications-dark",
    path: "/",
    isMember: true,
    prepare: openNotifications,
    faint: CORNERS,
  },
  {
    name: "mobile-notifications-light",
    path: "/",
    isMember: true,
    prepare: openNotifications,
    faint: PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "my-meals-light",
    path: "/me/meals",
    isMember: true,
  },
  {
    name: "my-meals-empty-light",
    path: "/me/meals",
    isMember: true,
    answers: NEW_MEMBER,
  },
  {
    name: "mobile-my-meals-light",
    path: "/me/meals",
    isMember: true,
  },
  {
    name: "meal-mine-dark",
    path: "/me/meals",
    isMember: true,
    prepare: (page) => openCard(page, CHICKEN),
    faint: FOOTER,
  },
  {
    name: "meal-search-light",
    path: "/me/meals",
    isMember: true,
    prepare: searchFood,
    faint: CORNERS,
  },
  {
    name: "mobile-meal-search-dark",
    path: "/me/meals",
    isMember: true,
    prepare: searchFood,
  },
  {
    name: "meal-errors-light",
    path: "/me/meals",
    isMember: true,
    prepare: sendEmptyMeal,
    faint: CORNERS + 2 * ALERT,
  },
  {
    name: "meal-edit-light",
    path: "/me/meals",
    isMember: true,
    prepare: (page) => openEdit(page, CHICKEN),
    faint: CORNERS,
  },
  {
    name: "mobile-meal-edit-light",
    path: "/me/meals",
    isMember: true,
    prepare: (page) => openEdit(page, CHICKEN),
  },
  {
    name: "meal-pieces-light",
    path: `/me/meals?meal=${EGGS_ID}`,
    isMember: true,
    faint: FOOTER,
  },
  {
    name: "mobile-meal-pieces-light",
    path: `/me/meals?meal=${EGGS_ID}`,
    isMember: true,
    faint: FOOTER,
  },
  {
    name: "meal-edit-pieces-light",
    path: `/me/meals?edit=${EGGS_ID}`,
    isMember: true,
    faint: CORNERS,
  },
  {
    name: "mobile-meal-edit-pieces-light",
    path: `/me/meals?edit=${EGGS_ID}`,
    isMember: true,
  },
  {
    name: "meal-delete-light",
    path: "/me/meals",
    isMember: true,
    prepare: (page) => askToDelete(page, CHICKEN),
    faint: CORNERS,
  },
  {
    name: "meal-added-toast-light",
    path: "/me/meals",
    isMember: true,
    prepare: duplicateChicken,
    faint: CORNERS,
  },
  {
    name: "food-add-light",
    path: "/me/meals",
    isMember: true,
    prepare: fillFood,
    faint: CORNERS,
  },
  {
    name: "mobile-food-add-light",
    path: "/me/meals",
    isMember: true,
    prepare: fillFood,
  },
  {
    name: "foods-light",
    path: "/me/meals",
    isMember: true,
    prepare: openFoods,
    faint: CORNERS + FOOTER,
  },
  {
    name: "food-delete-light",
    path: "/me/meals",
    isMember: true,
    prepare: deleteSkyr,
    faint: CORNERS,
  },
  {
    name: "my-days-light",
    path: "/me/days",
    isMember: true,
  },
  {
    name: "my-days-dark",
    path: "/me/days",
    isMember: true,
  },
  {
    name: "my-days-empty-light",
    path: "/me/days",
    isMember: true,
    answers: NEW_MEMBER,
  },
  {
    name: "my-days-english-light",
    path: "/me/days",
    isMember: true,
    prepare: speakEnglish,
  },
  {
    name: "mobile-my-days-dark",
    path: "/me/days",
    isMember: true,
  },
  {
    name: "day-mine-dark",
    path: "/me/days",
    isMember: true,
    prepare: (page) => openCard(page, "Journée ON"),
    faint: CORNERS,
  },
  {
    name: "mobile-day-mine-dark",
    path: `/me/days?day=${MY_DAYS[0].id}`,
    isMember: true,
  },
  {
    name: "day-errors-light",
    path: "/me/days",
    isMember: true,
    prepare: sendEmptyDay,
    faint: CORNERS,
  },
  {
    name: "day-edit-light",
    path: "/me/days",
    isMember: true,
    prepare: (page) => openEdit(page, "Journée ON"),
    faint: CORNERS,
  },
  {
    name: "mobile-day-edit-light",
    path: "/me/days",
    isMember: true,
    prepare: (page) => openEdit(page, "Journée ON"),
    faint: FOOTER,
  },
  {
    name: "day-mine-light",
    path: `/me/days?day=${MY_DAYS[0].id}`,
    isMember: true,
    faint: CORNERS,
  },
  {
    name: "day-training-light",
    path: `/me/days?day=${LEG_DAY.id}`,
    isMember: true,
    faint: CORNERS,
  },
  {
    name: "mobile-day-training-light",
    path: `/me/days?day=${LEG_DAY.id}`,
    isMember: true,
    prepare: waitForOpening,
    faint: FOOTER,
  },
  {
    name: "day-workout-gone-light",
    path: `/me/days?day=${MY_DAYS[0].id}`,
    isMember: true,
    answers: NO_PUSH,
    faint: CORNERS,
  },
  {
    name: "day-add-light",
    path: "/me/days",
    isMember: true,
    prepare: openNewDay,
    faint: CORNERS,
  },
  {
    name: "day-edit-dark",
    path: "/me/days",
    isMember: true,
    prepare: (page) => openEdit(page, "Journée ON"),
    faint: CORNERS,
  },
  {
    name: "day-edit-off-light",
    path: "/me/days",
    isMember: true,
    prepare: (page) => openEdit(page, "Journée OFF"),
    faint: CORNERS,
  },
  {
    name: "day-edit-training-light",
    path: `/me/days?edit=${LEG_DAY.id}`,
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "day-edit-kind-light",
    path: "/me/days",
    isMember: true,
    prepare: keepOnlyWorkout,
    faint: CORNERS,
  },
  {
    name: "day-delete-light",
    path: "/me/days",
    isMember: true,
    prepare: (page) => askToDelete(page, "Journée ON"),
    faint: CORNERS,
  },
  {
    name: "days-reorder-light",
    path: "/me/days",
    isMember: true,
    prepare: openOrder,
    faint: CORNERS,
  },
  { name: "my-health-light", path: "/me/health", isMember: true },
  {
    name: "my-health-english-light",
    path: "/me/health",
    isMember: true,
    faint: CORNERS,
    prepare: speakEnglish,
  },
  {
    name: "my-health-private-light",
    path: "/me/health",
    isMember: true,
    faint: CORNERS,
    answers: PRIVATE,
  },
  {
    name: "my-health-empty-light",
    path: "/me/health",
    isMember: true,
    answers: {
      ...NO_HEALTH,
      "/users/me/health-periods": periodsWith([]),
    },
  },
  {
    name: "mobile-my-health-light",
    path: "/me/health",
    isMember: true,
    faint: CORNERS,
  },
  {
    name: "health-mine-light",
    path: entryAt(MY_ENTRIES, "2026-12-23"),
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "health-mine-dark",
    path: entryAt(MY_ENTRIES, "2026-12-18"),
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "health-delete-light",
    path: entryAt(MY_ENTRIES, "2026-12-23"),
    isMember: true,
    prepare: deletePost,
  },
  {
    name: "health-add-light",
    path: "/me/health?add",
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "mobile-health-add-light",
    path: "/me/health?add",
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "health-errors-light",
    path: "/me/health?add",
    isMember: true,
    prepare: sendEmptyEntry,
  },
  {
    name: "health-add-week-light",
    path: "/me/health?add",
    isMember: true,
    prepare: waitForOpening,
    answers: WEEKLY,
  },
  {
    name: "mobile-health-add-week-light",
    path: "/me/health?add",
    isMember: true,
    prepare: waitForOpening,
    answers: WEEKLY,
  },
  {
    name: "health-edit-light",
    path: entryAt(MY_ENTRIES, "2026-12-23", "edit"),
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "health-edit-dark",
    path: entryAt(MY_ENTRIES, "2026-12-23", "edit"),
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "health-edit-english-light",
    path: entryAt(MY_ENTRIES, "2026-12-23", "edit"),
    isMember: true,
    prepare: async (page) => {
      await speakEnglish(page)
      await waitForOpening(page)
    },
  },
  {
    name: "mobile-health-edit-dark",
    path: entryAt(MY_ENTRIES, "2026-12-23", "edit"),
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "public-health-light",
    path: `${THEO}/health`,
    isMember: true,
  },
  {
    name: "public-health-private-light",
    path: `/users/${SARAH}/health`,
    isMember: true,
  },
  {
    name: "mobile-public-health-private-light",
    path: `/users/${SARAH}/health`,
    isMember: true,
  },
  {
    name: "public-health-visitor-light",
    path: `${THEO}/health`,
    faint: LANGUAGES,
  },
  {
    name: "health-public-light",
    path: entryAt(THEO_ENTRIES, "2026-11-30"),
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "mobile-health-public-light",
    path: entryAt(THEO_ENTRIES, "2026-11-30"),
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "settings-light",
    path: "/settings",
    isMember: true,
    prepare: (page) => chooseTheme(page, "Clair"),
    faint: MONITOR,
  },
  {
    name: "settings-dark",
    path: "/settings",
    isMember: true,
    prepare: (page) => chooseTheme(page, "Sombre"),
    faint: MONITOR,
  },
  {
    name: "account-delete-light",
    path: "/settings",
    isMember: true,
    prepare: deleteAccount,
    faint: CORNERS,
  },
  {
    name: "mobile-settings-light",
    path: "/settings",
    isMember: true,
    prepare: (page) => chooseTheme(page, "Clair"),
    faint: MONITOR + PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "settings-unconfirmed-light",
    path: "/settings",
    isMember: true,
    prepare: (page) => chooseTheme(page, "Clair"),
    faint: MONITOR,
    answers: UNCONFIRMED,
  },
  {
    name: "settings-health-private-light",
    path: "/settings",
    isMember: true,
    prepare: (page) => chooseTheme(page, "Clair"),
    faint: MONITOR,
    answers: {
      "/users/me": {
        json: { ...demo.me, health_shared: false, health_frequency: "weekly" },
      },
    },
  },
  {
    name: "settings-restock-light",
    path: "/settings",
    isMember: true,
    prepare: (page) => chooseTheme(page, "Clair"),
    faint: MONITOR,
    answers: restock("on"),
  },
  {
    name: "settings-restock-dark",
    path: "/settings",
    isMember: true,
    prepare: (page) => chooseTheme(page, "Sombre"),
    faint: MONITOR,
    answers: restock("on"),
  },
  {
    name: "settings-restock-english-light",
    path: "/settings",
    isMember: true,
    prepare: chooseLightInEnglish,
    faint: MONITOR,
    answers: restock("on"),
  },
  {
    name: "settings-restock-other-light",
    path: "/settings",
    isMember: true,
    prepare: (page) => chooseTheme(page, "Clair"),
    faint: MONITOR,
    answers: restock("otherThreshold"),
  },
  {
    name: "settings-restock-error-light",
    path: "/settings",
    isMember: true,
    prepare: typeWrongThreshold,
    faint: MONITOR,
    answers: restock("otherThreshold"),
  },
  {
    name: "settings-restock-connected-light",
    path: "/settings",
    isMember: true,
    prepare: (page) => chooseTheme(page, "Clair"),
    faint: MONITOR,
    answers: restock("connected"),
  },
  {
    name: "settings-restock-file-light",
    path: "/settings",
    isMember: true,
    prepare: (page) => chooseTheme(page, "Clair"),
    faint: MONITOR,
    answers: restock("file"),
  },
  {
    name: "calendar-address-light",
    path: "/settings",
    isMember: true,
    prepare: changeAddress,
    answers: restock("connected"),
  },
  {
    name: "calendar-light",
    path: CALENDAR,
    faint: LANGUAGES,
    answers: calendar("notAdded"),
  },
  {
    name: "calendar-dark",
    path: CALENDAR,
    faint: LANGUAGES,
    answers: calendar("notAdded"),
  },
  {
    name: "calendar-english-light",
    path: CALENDAR,
    prepare: speakEnglish,
    faint: LANGUAGES,
    answers: calendar("notAdded"),
  },
  {
    name: "calendar-apple-light",
    path: CALENDAR,
    prepare: (page) => pickCalendar(page, /^Apple Calendrier/),
    faint: LANGUAGES,
    answers: calendar("notAdded"),
  },
  {
    name: "calendar-outlook-light",
    path: CALENDAR,
    prepare: (page) => pickCalendar(page, /^Outlook Compte/),
    faint: LANGUAGES,
    answers: calendar("notAdded"),
  },
  {
    name: "calendar-more-light",
    path: CALENDAR,
    prepare: showAddress,
    faint: LANGUAGES,
    answers: calendar("notAdded"),
  },
  {
    name: "calendar-connected-light",
    path: CALENDAR,
    faint: LANGUAGES,
    answers: calendar("connected"),
  },
  {
    name: "calendar-outdated-light",
    path: CALENDAR,
    faint: LANGUAGES + ALERT,
    answers: calendar("fileOutdated"),
  },
  {
    name: "calendar-empty-light",
    path: CALENDAR,
    faint: LANGUAGES,
    answers: calendar("empty"),
  },
  {
    name: "calendar-gone-light",
    path: CALENDAR,
    faint: LANGUAGES,
    answers: {
      [CALENDAR_CALL]: { status: 404, json: { code: "not_found" } },
    },
  },
  {
    name: "mobile-calendar-light",
    path: CALENDAR,
    faint: LANGUAGES + PHONE_LOGO,
    answers: calendar("notAdded"),
  },
  {
    name: "mobile-calendar-apple-light",
    path: CALENDAR,
    prepare: (page) => pickCalendar(page, /^Apple Calendrier/),
    faint: LANGUAGES + PHONE_LOGO,
    answers: calendar("notAdded"),
  },
  {
    name: "mobile-calendar-more-light",
    path: CALENDAR,
    prepare: showAddress,
    faint: LANGUAGES + PHONE_LOGO,
    answers: calendar("notAdded"),
  },
  {
    name: "mobile-calendar-outdated-dark",
    path: CALENDAR,
    faint: LANGUAGES + ALERT + PHONE_LOGO,
    answers: calendar("fileOutdated"),
  },
  {
    name: "mobile-settings-restock-light",
    path: "/settings",
    isMember: true,
    prepare: (page) => chooseTheme(page, "Clair"),
    faint: MONITOR + PHONE_LOGO + PHONE_NUMBER,
    answers: restock("on"),
  },
  {
    name: "mobile-settings-restock-connected-light",
    path: "/settings",
    isMember: true,
    prepare: (page) => chooseTheme(page, "Clair"),
    faint: MONITOR + PHONE_LOGO + PHONE_NUMBER,
    answers: restock("connected"),
  },
  {
    name: "health-share-light",
    path: "/settings",
    isMember: true,
    prepare: shareAgain,
    answers: PRIVATE,
  },
  {
    name: "mobile-health-share-light",
    path: "/settings",
    isMember: true,
    prepare: shareAgain,
    answers: PRIVATE,
  },
  {
    name: "email-fix-light",
    path: "/settings",
    isMember: true,
    prepare: fixEmail,
    faint: CORNERS,
    answers: UNCONFIRMED,
  },
  {
    name: "mobile-email-fix-light",
    path: "/settings",
    isMember: true,
    prepare: fixEmail,
    faint: CORNERS + PHONE_LOGO + PHONE_NUMBER,
    answers: UNCONFIRMED,
  },
  {
    name: "feedback-light",
    path: "/feedback",
    isMember: true,
  },
  {
    name: "feedback-dark",
    path: "/feedback",
    isMember: true,
  },
  {
    name: "feedback-english-light",
    path: "/feedback",
    isMember: true,
    prepare: speakEnglish,
  },
  {
    name: "feedback-bugs-light",
    path: "/feedback/bugs",
    isMember: true,
  },
  {
    name: "feedback-mine-light",
    path: "/feedback",
    isMember: true,
    prepare: showMine,
  },
  {
    name: "feedback-empty-light",
    path: "/feedback",
    isMember: true,
    answers: {
      "/feedback": {
        json: { items: [], total: 0, ideas_count: 0, bugs_count: 0 },
      },
    },
  },
  {
    name: "mobile-feedback-light",
    path: "/feedback",
    isMember: true,
    faint: PHONE_LOGO + PHONE_VOTE,
  },
  {
    name: "mobile-feedback-bugs-dark",
    path: "/feedback/bugs",
    isMember: true,
    faint: ORDER + PHONE_POSTS,
  },
  {
    name: "post-voted-light",
    path: postAt("idea", "Copier le repas d'un autre membre"),
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "post-mine-light",
    path: postAt("idea", MY_IDEA),
    isMember: true,
    prepare: waitForOpening,
    faint: STATUS + FOOTER + CORNERS,
  },
  {
    name: "mobile-post-mine-light",
    path: postAt("idea", MY_IDEA),
    isMember: true,
    prepare: waitForOpening,
    faint: ORDER,
  },
  {
    name: "post-frozen-light",
    path: postAt("bug", "Le menu reste ouvert quand je reviens en arrière"),
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "post-declined-light",
    path: postAt("idea", "Un classement des membres"),
    isMember: true,
    prepare: waitForOpening,
    faint: STATUS + FOOTER + CORNERS,
  },
  {
    name: "post-done-dark",
    path: postAt("idea", "Choisir l'ordre de mes journées"),
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "post-delete-light",
    path: postAt("idea", MY_IDEA),
    isMember: true,
    prepare: deletePost,
    faint: CORNERS,
  },
  {
    name: "post-add-light",
    path: "/feedback?add",
    isMember: true,
    prepare: waitForOpening,
    faint: KINDS + CORNERS,
  },
  {
    name: "mobile-post-add-light",
    path: "/feedback?add",
    isMember: true,
    prepare: waitForOpening,
    faint: KINDS,
  },
  {
    name: "post-errors-light",
    path: "/feedback/bugs?add",
    isMember: true,
    prepare: sendEmptyPost,
    faint: CORNERS,
  },
  {
    name: "post-edit-light",
    path: postAt("idea", MY_IDEA, "edit"),
    isMember: true,
    prepare: waitForOpening,
    faint: KINDS + CORNERS,
  },
  {
    name: "post-locked-light",
    path: postAt("idea", MY_IDEA, "edit"),
    isMember: true,
    prepare: saveTooLate,
    faint: CORNERS,
  },
  {
    name: "mobile-post-locked-light",
    path: postAt("idea", MY_IDEA, "edit"),
    isMember: true,
    prepare: saveTooLate,
  },
  {
    name: "post-admin-light",
    path: postAt("idea", "Scanner le code-barres d'un aliment"),
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
    answers: ADMIN,
  },
  {
    name: "post-decline-light",
    path: postAt("idea", "Une liste de courses"),
    isMember: true,
    prepare: declinePost,
    faint: FOOTER + CORNERS,
    answers: ADMIN,
  },
  {
    name: "post-decline-dark",
    path: postAt("idea", "Une liste de courses"),
    isMember: true,
    prepare: declinePost,
    faint: FOOTER + CORNERS,
    answers: ADMIN,
  },
  {
    name: "post-decline-english-light",
    path: postAt("idea", "Une liste de courses"),
    isMember: true,
    prepare: declinePostInEnglish,
    faint: FOOTER + CORNERS,
    answers: ADMIN,
  },
  {
    name: "mobile-post-decline-light",
    path: postAt("idea", "Une liste de courses"),
    isMember: true,
    prepare: declinePost,
    faint: CORNERS,
    answers: ADMIN,
  },
  {
    name: "my-workouts-light",
    path: "/me/workouts",
    isMember: true,
  },
  {
    name: "my-workouts-dark",
    path: "/me/workouts",
    isMember: true,
  },
  {
    name: "my-workouts-english-light",
    path: "/me/workouts",
    isMember: true,
    prepare: speakEnglish,
  },
  {
    name: "my-workouts-empty-light",
    path: "/me/workouts",
    isMember: true,
    answers: NEW_MEMBER,
  },
  {
    name: "mobile-my-workouts-light",
    path: "/me/workouts",
    isMember: true,
  },
  {
    name: "public-workouts-light",
    path: `${THEO}/workouts`,
    isMember: true,
  },
  {
    name: "workout-mine-light",
    path: workoutAt("Push"),
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "workout-mine-dark",
    path: workoutAt("Circuit express"),
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "mobile-workout-mine-dark",
    path: workoutAt("Push"),
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "workout-public-light",
    path: `${THEO}/workouts?workout=${THEO_WORKOUTS[0].id}`,
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "workout-delete-light",
    path: "/me/workouts",
    isMember: true,
    prepare: (page) => askToDelete(page, "Push"),
    faint: CORNERS,
  },
  {
    name: "workout-add-light",
    path: "/me/workouts?add",
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "workout-errors-light",
    path: "/me/workouts?add",
    isMember: true,
    prepare: sendEmptyWorkout,
    faint: CORNERS,
  },
  {
    name: "workout-methods-light",
    path: "/me/workouts?add",
    isMember: true,
    prepare: addTask,
    faint: CORNERS,
  },
  {
    name: "mobile-workout-methods-light",
    path: "/me/workouts?add",
    isMember: true,
    prepare: addTask,
  },
  {
    name: "workout-edit-light",
    path: PUSH,
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "workout-edit-dark",
    path: PUSH,
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "mobile-workout-edit-light",
    path: PUSH,
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "workout-edit-english-light",
    path: PUSH,
    isMember: true,
    prepare: speakEnglish,
    faint: CORNERS,
  },
  {
    name: "task-classic-light",
    path: PUSH,
    isMember: true,
    prepare: (page) => openTask(page, "Développé militaire"),
    faint: CORNERS,
  },
  {
    name: "task-top-set-light",
    path: PUSH,
    isMember: true,
    prepare: (page) => openTask(page, "Développé couché"),
    faint: CORNERS,
  },
  {
    name: "mobile-task-top-set-light",
    path: PUSH,
    isMember: true,
    prepare: (page) => openTask(page, "Développé couché"),
  },
  {
    name: "task-top-set-english-light",
    path: PUSH,
    isMember: true,
    prepare: openTaskInEnglish,
    faint: CORNERS,
  },
  {
    name: "task-drop-set-light",
    path: PUSH,
    isMember: true,
    prepare: (page) => openTask(page, "Extension triceps à la poulie"),
    faint: CORNERS,
  },
  {
    name: "task-bi-set-light",
    path: PUSH,
    isMember: true,
    prepare: (page) =>
      openTask(page, "Élévations latérales + Élévations frontales"),
    faint: CORNERS,
  },
  {
    name: "task-superset-light",
    path: workoutAt("Jambes", "edit"),
    isMember: true,
    prepare: (page) => openTask(page, "Leg extension + Leg curl"),
    faint: CORNERS,
  },
  {
    name: "task-circuit-light",
    path: PUSH,
    isMember: true,
    prepare: (page) =>
      openTask(page, "Pompes, dips sur banc, gainage dynamique"),
    faint: CORNERS,
  },
  {
    name: "task-circuit-dark",
    path: PUSH,
    isMember: true,
    prepare: (page) =>
      openTask(page, "Pompes, dips sur banc, gainage dynamique"),
    faint: CORNERS + SHADOW_LINE,
  },
  {
    name: "mobile-task-circuit-light",
    path: PUSH,
    isMember: true,
    prepare: (page) =>
      openTask(page, "Pompes, dips sur banc, gainage dynamique"),
  },
  {
    name: "task-heavier-light",
    path: PUSH,
    isMember: true,
    prepare: makeDropSet,
    faint: CORNERS,
  },
  {
    name: "task-errors-light",
    path: "/me/workouts?add",
    isMember: true,
    prepare: sendEmptyTask,
    faint: CORNERS,
  },
  {
    name: "task-range-light",
    path: PUSH,
    isMember: true,
    prepare: (page) => openTask(page, "Développé militaire"),
    faint: CORNERS,
  },
  {
    name: "task-suggestions-light",
    path: "/me/workouts?add",
    isMember: true,
    prepare: (page) => nameExercise(page, "Classique"),
    faint: CORNERS,
  },
  {
    name: "mobile-task-suggestions-light",
    path: "/me/workouts?add",
    isMember: true,
    prepare: (page) => nameExercise(page, "Bi-set"),
    faint: CORNERS,
  },
  {
    name: "exercises-light",
    path: "/me/workouts?exercises",
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "mobile-exercises-light",
    path: "/me/workouts?exercises",
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "exercise-add-light",
    path: "/me/workouts?exercises",
    isMember: true,
    prepare: (page) => openExercise(page, "Créer un exercice"),
    faint: CORNERS,
  },
  {
    name: "exercise-merge-light",
    path: "/me/workouts?exercises",
    isMember: true,
    prepare: mergeExercise,
    faint: CORNERS,
  },
  {
    name: "exercise-used-light",
    path: "/me/workouts?exercises",
    isMember: true,
    prepare: (page) => openExercise(page, "Supprimer Squat"),
    faint: CORNERS,
  },
  {
    name: "back-meal-light",
    path: `/me/days?day=${MEAL_DAY.id}&meal=${CHICKEN_ID}`,
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "mobile-back-meal-light",
    path: `/me/days?day=${MEAL_DAY.id}&meal=${CHICKEN_ID}`,
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "home-workout-done-light",
    path: "/",
    isMember: true,
    answers: DONE_TODAY,
    faint: CORNERS,
  },
  {
    name: "workout-validate-light",
    path: workoutAt("Push", "validate"),
    isMember: true,
    prepare: waitForLast,
    faint: CORNERS,
    leftOut: [DONE_ON],
  },
  {
    name: "workout-validate-errors-light",
    path: workoutAt("Push", "validate"),
    isMember: true,
    prepare: validateRange,
    faint: CORNERS,
    leftOut: [DONE_ON],
  },
  {
    name: "mobile-workout-validate-light",
    path: workoutAt("Push", "validate"),
    isMember: true,
    prepare: waitForLast,
    faint: CORNERS,
    leftOut: [PHONE_DONE_ON],
  },
  { name: "history-light", path: "/me/progress/history", isMember: true },
  {
    name: "mobile-history-light",
    path: "/me/progress/history",
    isMember: true,
    faint: PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "log-light",
    path: logAt(LATEST_PUSH),
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "mobile-log-light",
    path: logAt(LATEST_PUSH),
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "log-edit-light",
    path: logAt(LATEST_PUSH, "edit"),
    isMember: true,
    prepare: waitForLast,
    answers: PUSH_WITHOUT_RANGE,
    faint: CORNERS,
    leftOut: [DONE_ON],
  },
  {
    name: "log-delete-light",
    path: logAt(LATEST_PUSH),
    isMember: true,
    prepare: deleteLog,
    faint: CORNERS,
  },
  {
    name: "log-from-workout-light",
    path: `${workoutAt("Push")}&log=${LOGS.october.id}`,
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "progress-light",
    path: PROGRESS,
    isMember: true,
    faint: CHART_CORNERS,
  },
  {
    name: "progress-two-light",
    path: PROGRESS,
    isMember: true,
    prepare: (page) => showCharts(page, 2),
    faint: CHART_CORNERS,
  },
  {
    name: "progress-one-light",
    path: PROGRESS,
    isMember: true,
    prepare: async (page) => {
      await showCharts(page, 1)
      await pointAt(page, 0, "Lundi 7 décembre")
    },
    faint: CHART_CORNERS,
  },
  {
    name: "progress-six-light",
    path: PROGRESS,
    isMember: true,
    prepare: (page) => showCharts(page, 6),
    answers: charts(CHARTS),
    faint: CHART_CORNERS,
  },
  {
    name: "progress-dark",
    path: PROGRESS,
    isMember: true,
    prepare: (page) => pointAt(page, 1, "Semaine du 30 nov."),
    faint: CHART_CORNERS,
  },
  {
    name: "progress-english-light",
    path: PROGRESS,
    isMember: true,
    prepare: async (page) => {
      await speakEnglish(page)
      await pointAt(page, 0, "Monday, December 14")
    },
    faint: CHART_CORNERS,
  },
  {
    name: "progress-six-months-light",
    path: PROGRESS,
    isMember: true,
    prepare: async (page) => {
      await page.getByLabel("Période de tous les graphiques").selectOption("6m")
    },
    answers: charts(demo.charts.sixMonths),
    faint: CHART_CORNERS,
  },
  {
    name: "progress-empty-light",
    path: PROGRESS,
    isMember: true,
    answers: { "/users/me/workout-logs": NO_LOGS },
  },
  {
    name: "progress-no-chart-light",
    path: PROGRESS,
    isMember: true,
    answers: charts([]),
  },
  {
    name: "progress-no-muscle-light",
    path: PROGRESS,
    isMember: true,
    answers: NO_MUSCLE,
    faint: CHART_CORNERS,
  },
  {
    name: "chart-menu-light",
    path: PROGRESS,
    isMember: true,
    prepare: openChartMenu,
    faint: CHART_CORNERS + CHART_MENU,
  },
  {
    name: "chart-table-light",
    path: PROGRESS,
    isMember: true,
    prepare: (page) => pickInChartMenu(page, "Voir les chiffres"),
    faint: CHART_CORNERS,
  },
  {
    name: "chart-week-light",
    path: PROGRESS,
    isMember: true,
    prepare: async (page) => {
      await page.getByRole("listitem").filter({ hasText: "Pectoraux" }).hover()
      await page.getByRole("status").waitFor()
    },
    faint: CHART_CORNERS,
  },
  {
    name: "chart-last-week-light",
    path: PROGRESS,
    isMember: true,
    prepare: async (page) => {
      await page.getByRole("button", { name: "Semaine précédente" }).click()
      await page.getByText("La semaine dernière").waitFor()
      await hideFocus(page)
      await page.mouse.move(0, 0)
    },
    answers: preview("lastWeek"),
    faint: CHART_CORNERS,
  },
  {
    name: "charts-reorder-light",
    path: `${PROGRESS}?reorder`,
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS + ORDER,
  },
  {
    name: "chart-delete-light",
    path: PROGRESS,
    isMember: true,
    prepare: async (page) => {
      await pickInChartMenu(page, "Supprimer")
      await page.getByRole("alertdialog").waitFor()
    },
    faint: CORNERS,
  },
  {
    name: "chart-add-light",
    path: `${PROGRESS}?add`,
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "chart-form-methods-light",
    path: `${PROGRESS}?add`,
    isMember: true,
    prepare: (page) => pickTemplate(page, "Un exercice, méthode par méthode"),
    answers: preview("methods"),
    faint: CORNERS,
  },
  {
    name: "chart-form-compare-light",
    path: `${PROGRESS}?add`,
    isMember: true,
    prepare: (page) => pickTemplate(page, "Comparer plusieurs exercices"),
    answers: preview("compare"),
    faint: CORNERS,
  },
  {
    name: "chart-form-two-light",
    path: `${PROGRESS}?add`,
    isMember: true,
    prepare: (page) => pickTemplate(page, "Deux indicateurs ensemble"),
    answers: preview("two"),
    faint: CORNERS,
  },
  {
    name: "chart-form-week-light",
    path: `${PROGRESS}?add`,
    isMember: true,
    prepare: (page) => pickTemplate(page, "Volume par muscle"),
    answers: preview("volume"),
    faint: CORNERS,
  },
  {
    name: "chart-form-errors-light",
    path: `${PROGRESS}?add`,
    isMember: true,
    prepare: async (page) => {
      await pickTemplate(page, "Partir de zéro")
      await page.getByRole("button", { name: "Ajouter le graphique" }).click()
      await hideFocus(page)
      await page.mouse.move(0, 0)
    },
    answers: preview("free"),
    faint: CORNERS + ALERT,
  },
  {
    name: "chart-form-options-light",
    path: setUp(0),
    isMember: true,
    prepare: showMoreOptions,
    faint: CORNERS,
  },
  {
    name: "chart-form-dark",
    path: setUp(3),
    isMember: true,
    prepare: waitForOpening,
    faint: CORNERS,
  },
  {
    name: "exercises-no-muscle-light",
    path: `${PROGRESS}?exercises`,
    isMember: true,
    prepare: waitForOpening,
    answers: NO_MUSCLE,
    faint: CORNERS,
  },
  {
    name: "back-progress-light",
    path: "/",
    isMember: true,
    prepare: async (page) => {
      await openMenu(page)
      await page.getByRole("menuitem", { name: "Ma progression" }).click()
      await page.getByRole("heading", { name: "Ma progression" }).waitFor()
      await hideFocus(page)
      await page.mouse.move(0, 0)
    },
    faint: CHART_CORNERS,
  },
  {
    name: "back-login-light",
    path: THEO,
    prepare: async (page) => {
      await page.getByRole("link", { name: "Se connecter" }).first().click()
      await fillLogIn(page)
      await page.mouse.move(0, 0)
    },
    faint: LANGUAGES,
  },
  {
    name: "back-calendar-light",
    path: "/settings",
    isMember: true,
    prepare: async (page) => {
      await page.getByRole("link", { name: "Ajouter à mon calendrier" }).click()
      await page.getByRole("heading", { level: 1 }).waitFor()
      await page.mouse.move(0, 0)
    },
    answers: { ...restock("on"), ...calendar("notAdded") },
    faint: LANGUAGES,
  },
  {
    name: "mobile-progress-light",
    path: PROGRESS,
    isMember: true,
    faint: PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "mobile-progress-one-light",
    path: PROGRESS,
    isMember: true,
    prepare: (page) => showCharts(page, 1),
    faint: PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "mobile-progress-three-light",
    path: PROGRESS,
    isMember: true,
    prepare: (page) => showCharts(page, 3),
    faint: PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "mobile-progress-dark",
    path: PROGRESS,
    isMember: true,
    prepare: (page) => pointAt(page, 0, "Lundi 14 décembre"),
    faint: PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "mobile-chart-menu-light",
    path: PROGRESS,
    isMember: true,
    prepare: openChartMenu,
    faint: PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "mobile-chart-add-light",
    path: `${PROGRESS}?add`,
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "mobile-chart-form-light",
    path: `${PROGRESS}?add`,
    isMember: true,
    prepare: (page) => pickTemplate(page, "Un exercice, méthode par méthode"),
    answers: preview("methods"),
  },
  {
    name: "mobile-chart-form-options-light",
    path: setUp(0),
    isMember: true,
    prepare: showMoreOptions,
  },
  {
    name: "mobile-progress-empty-light",
    path: PROGRESS,
    isMember: true,
    answers: { "/users/me/workout-logs": NO_LOGS },
    faint: PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "health-stats-light",
    path: HEALTH_STATS,
    isMember: true,
    faint: CHART_CORNERS,
  },
  {
    name: "health-stats-dark",
    path: HEALTH_STATS,
    isMember: true,
    prepare: (page) => pointAt(page, 1, "Semaine du 7 déc."),
    faint: CHART_CORNERS,
  },
  {
    name: "health-stats-two-light",
    path: HEALTH_STATS,
    isMember: true,
    prepare: async (page) => {
      await showCharts(page, 2)
      await pointAt(page, 0, "Semaine du 14 déc.")
    },
    answers: healthCharts(HEALTH_CHARTS.slice(4)),
    faint: CHART_CORNERS,
  },
  {
    name: "health-stats-english-light",
    path: HEALTH_STATS,
    isMember: true,
    prepare: async (page) => {
      await speakEnglish(page)
      await pointAt(page, 2, "Week of Dec 7")
    },
    faint: CHART_CORNERS,
  },
  {
    name: "health-stats-empty-light",
    path: HEALTH_STATS,
    isMember: true,
    answers: NO_HEALTH,
  },
  {
    name: "health-stats-no-chart-light",
    path: HEALTH_STATS,
    isMember: true,
    answers: healthCharts([]),
  },
  {
    name: "health-chart-table-light",
    path: HEALTH_STATS,
    isMember: true,
    prepare: (page) => pickInChartMenu(page, "Voir les chiffres"),
    answers: healthCharts([HEALTH_CHARTS[4], ...HEALTH_CHARTS.slice(1, 4)]),
    faint: CHART_CORNERS,
  },
  {
    name: "health-chart-add-light",
    path: `${HEALTH_STATS}?add`,
    isMember: true,
    prepare: waitForOpening,
  },
  {
    name: "health-chart-form-light",
    path: `${HEALTH_STATS}?add`,
    isMember: true,
    prepare: (page) => pickTemplate(page, "Poids et sommeil"),
    answers: healthPreview("both"),
  },
  {
    name: "health-chart-form-scores-light",
    path: `${HEALTH_STATS}?add`,
    isMember: true,
    prepare: (page) => pickTemplate(page, "Toutes mes notes"),
    answers: healthPreview("scores"),
  },
  {
    name: "health-chart-form-options-light",
    path: setUpHealth(0),
    isMember: true,
    prepare: showMoreOptions,
    faint: CORNERS,
  },
  {
    name: "mobile-health-stats-light",
    path: HEALTH_STATS,
    isMember: true,
    answers: healthCharts(HEALTH_CHARTS.slice(0, 5)),
    faint: PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "mobile-health-stats-dark",
    path: HEALTH_STATS,
    isMember: true,
    prepare: (page) => pointAt(page, 0, "Mercredi 16 décembre"),
    answers: healthCharts([HEALTH_CHARTS[2], HEALTH_CHARTS[1]]),
    faint: PHONE_LOGO + PHONE_NUMBER,
  },
  {
    name: "mobile-health-chart-form-light",
    path: `${HEALTH_STATS}?add`,
    isMember: true,
    prepare: (page) => pickTemplate(page, "Poids et sommeil"),
    answers: healthPreview("both"),
  },
]

/** What the search of a food finds. */
const SEARCHES: Record<string, unknown> = demo.foodSearch

/** What the API answers. */
const ANSWERS: Answers = {
  "/users": { json: demo.users },
  "/users/me": { json: demo.me },
  "/users/me/supplements": { json: demo.mySupplements },
  "/default-images": { json: demo.defaultImages },
  "/default-images/automatic": { json: demo.defaultImages.at(-1) },
  "/users/me/meals": { json: MY_MEALS },
  "/users/me/workouts": { json: MY_WORKOUTS },
  "/users/me/exercises": { json: demo.exercises.all },
  "/users/me/diet-days": { json: MY_DAYS },
  "/users/me/foods": { json: demo.myFoods },
  "/diet-days": { json: demo.latestDietDays },
  "/notifications": { json: demo.notifications },
  ...Object.fromEntries(
    Object.entries(demo.profiles).map(([id, json]) => [
      `/users/${id}`,
      { json },
    ])
  ),
  ...Object.fromEntries(
    Object.entries(demo.supplements).map(([id, json]) => [
      `/users/${id}/supplements`,
      { json },
    ])
  ),
  ...Object.fromEntries(
    Object.entries(demo.meals).map(([id, json]) => [
      `/users/${id}/meals`,
      { json },
    ])
  ),
  ...Object.fromEntries(
    Object.entries(demo.workouts).map(([id, json]) => [
      `/users/${id}/workouts`,
      { json },
    ])
  ),
  ...Object.fromEntries(
    Object.entries(demo.dietDays).map(([id, json]) => [
      `/users/${id}/diet-days`,
      { json },
    ])
  ),
  ...Object.fromEntries(
    Object.entries(demo.restocks).map(([id, json]) => [
      `/supplements/${id}/restocks`,
      { json },
    ])
  ),
  ...Object.fromEntries(
    POSTS.map((json) => [`/feedback/${json.id}`, { json }])
  ),
  ...restock("off"),
  "/users/me/health-periods": periodsWith(MY_ENTRIES),
  ...Object.fromEntries(
    Object.values(ENTRIES)
      .flatMap((entries) => (entries ?? []) as Entry[])
      .map((json) => [`/health-entries/${json.id}`, { json }])
  ),
  ...Object.fromEntries(
    [...LOGS.latest.items, LOGS.october, LOGS.today].map((json) => [
      `/workout-logs/${json.id}`,
      { json },
    ])
  ),
  [`/workouts/${LATEST_PUSH.workout_id}/last-performances`]: {
    json: demo.lastPerformances.push,
  },
  [`/workout-logs/${LATEST_PUSH.id}/last-performances`]: {
    json: demo.lastPerformances.beforeLatestPush,
  },
  "/users/me/charts": { json: demo.charts.twelveWeeks.slice(0, 4) },
  "/users/me/health-charts": { json: HEALTH_CHARTS.slice(0, 4) },
  "/meals": { status: 201, json: CHICKEN_COPY },
  "/auth/login": { status: 401, json: { code: "wrong_credentials" } },
  "/auth/register": { status: 409, json: { code: "username_taken" } },
  "/auth/forgotten-password": { status: 204 },
  "/auth/reset-password": { status: 204 },
  "/auth/verify-email": { status: 204 },
}

/** The ideas or the bugs, for the filter that is asked. They are in the order of the votes. */
function postsFor(search: URLSearchParams) {
  const items = demo.feedback[search.get("category") as Category].filter(
    (post) => !search.has("mine") || post.author?.id === demo.me.id
  )
  const { idea, bug } = demo.feedback
  return {
    items,
    total: items.length,
    ideas_count: idea.length,
    bugs_count: bug.length,
  }
}

/** The last ones, or the last one of a workout. */
function logsFor(search: URLSearchParams) {
  const id = search.get("workout_id")
  if (id === null) return LOGS.latest
  const items = LOGS.latest.items.filter(({ workout_id }) => workout_id === id)
  return { ...LOGS.latest, items: items.slice(0, 1), total: items.length }
}

/** One page of the entries of a member. */
function healthOf(pathname: string, search: URLSearchParams) {
  const id = pathname.split("/").at(-2)!
  const entries = entriesOf(id === "me" ? demo.me.id : id)
  if (!entries) return { status: 403, json: { code: "health_private" } }
  const offset = Number(search.get("offset"))
  const items = entries.slice(offset, offset + Number(search.get("limit")))
  return { json: { items, total: entries.length } }
}

for (const screen of SCREENS) {
  test(screen.name, async ({ page }) => {
    const mockup = readFileSync(`design/screens/${screen.name}.png`)
    // A PNG file starts with its size.
    const width = mockup.readUInt32BE(16)
    const height = mockup.readUInt32BE(20)

    await page.setViewportSize({ width, height })
    await page.emulateMedia({
      colorScheme: screen.name.endsWith("dark") ? "dark" : "light",
    })
    await page.clock.setFixedTime(`${demo.today}T${demo.now}:00+01:00`)
    await page.route("http://localhost:8100/api/v1/**", (route) => {
      const { pathname, searchParams } = new URL(route.request().url())
      const answers: Answers = {
        ...ANSWERS,
        ...(pathname.endsWith("/feedback") && {
          "/feedback": { json: postsFor(searchParams) },
        }),
        ...(pathname.endsWith("/workout-logs") && {
          "/users/me/workout-logs": { json: logsFor(searchParams) },
        }),
        ...(pathname.endsWith("/health-entries") && {
          [pathname.replace("/api/v1", "")]: healthOf(pathname, searchParams),
        }),
        ...screen.answers,
      }
      const search = searchParams.get("search")
      if (search) return route.fulfill({ json: SEARCHES[search] })
      return route.fulfill(answers[pathname.replace("/api/v1", "")])
    })
    await page.route("**/demo/*", (route) =>
      route.fulfill({
        path: `design/images/${basename(route.request().url())}`,
      })
    )
    if (screen.isMember) {
      await page.addInitScript(() =>
        localStorage.setItem("wdawt-session", '{"access_token":"demo"}')
      )
    }
    await page.goto(screen.path)
    await screen.prepare?.(page)
    // The whole page is in the picture, so this moves nothing. Chromium draws a dialog apart when it
    // is fixed, by other tiles than the mockup: what crosses two of them came out in two ways.
    await page.addStyleTag({ content: ".fixed { position: absolute }" })

    // Tries again while the page loads.
    await expect(async () => {
      await joinStrokes(page)
      const site = await page.screenshot({
        path: `.screens/${screen.name}.png`,
        animations: "disabled",
      })
      const result = await compare(page, mockup, site, screen.leftOut ?? [])
      writeFileSync(`.screens/${screen.name}-differences.png`, result.picture)
      expect(result.visible, "pixels that differ").toBe(0)
      expect(result.faint, "pixels that differ a little").toBeLessThanOrEqual(
        screen.faint ?? 0
      )
      expect(await textsInSystemFonts(page), "texts in another font").toEqual(
        []
      )
    }).toPass({ timeout: 5_000 })
  })
}

/** The mockups round every number of these drawings, which is enough to change some of their pixels. */
const ROUNDED = {
  "lucide-eye":
    "M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0",
  "lucide-moon":
    "M20.99 12.49a9 9 0 1 1-9.48-9.48c.41-.02.62.46.4.8a6 6 0 0 0 8.27 8.27c.35-.21.83 0 .81.41",
  "lucide-pencil":
    "M21.17 6.81a2.82 2.82 0 0 0-3.98-3.98L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5zM15 5l4 4",
}

/**
 * The mockups draw these icons in one stroke, and Lucide in several. Their crossings are lighter:
 * this is not a difference of drawing.
 */
async function joinStrokes(page: Page) {
  await page.evaluate((rounded) => {
    const icons = document.querySelectorAll(
      ".lucide-x, .lucide-external-link, .lucide-plus, .lucide-trash-2, .lucide-sun, .lucide-pill"
    )
    for (const icon of icons) {
      const strokes = [...icon.querySelectorAll("path")]
      // Each one starts from the corner of the icon again.
      const all = strokes.map((stroke) => `M0 0${stroke.getAttribute("d")}`)
      strokes.forEach((stroke) => stroke.setAttribute("d", ""))
      strokes[0].setAttribute("d", all.join(""))
    }
    for (const [name, drawing] of Object.entries(rounded)) {
      for (const icon of document.getElementsByClassName(name)) {
        const [first, ...others] = icon.querySelectorAll("path")
        first.setAttribute("d", drawing)
        others.forEach((stroke) => stroke.setAttribute("d", ""))
      }
    }
  }, ROUNDED)
}

async function showCharts(page: Page, count: number) {
  await page.getByRole("radio", { name: `${count}`, exact: true }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

/** From the last day, until the one of the picture. The focus is then hidden, and the day stays. */
async function pointAt(page: Page, index: number, day: string) {
  const plot = page.getByRole("slider").nth(index)
  const { x, y, width } = (await plot.boundingBox())!
  for (let from = width - 1; from > 0; from -= 4) {
    await page.mouse.move(x + from, y + 40)
    if (await plot.getByText(day).isVisible()) return
  }
  throw new Error(`${day} is not in this chart.`)
}

async function openChartMenu(page: Page) {
  await page
    .getByRole("button", { name: /^Autres actions/ })
    .first()
    .click()
  await page.getByRole("menuitem", { name: "Dupliquer" }).waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function pickInChartMenu(page: Page, name: string) {
  await openChartMenu(page)
  await page.getByRole("menuitem", { name }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function pickTemplate(page: Page, name: string) {
  await waitForOpening(page)
  await page.getByRole("button", { name }).click()
  await page.getByRole("radiogroup", { name: "Affichage" }).waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function showMoreOptions(page: Page) {
  await waitForOpening(page)
  await page.getByRole("button", { name: "Plus d'options" }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function fillLogIn(page: Page) {
  await page.getByLabel("E-mail").fill("camille@example.com")
  await page.getByLabel("Mot de passe", { exact: true }).fill("motdepasse")
  await hideFocus(page)
}

async function failToLogIn(page: Page) {
  await fillLogIn(page)
  await page.getByRole("button", { name: "Se connecter" }).click()
  await page.getByRole("alert").waitFor()
}

async function fillSignUp(page: Page) {
  await page.getByLabel("Nom d'utilisateur").fill("Camille")
  await fillLogIn(page)
}

async function failToSignUp(page: Page) {
  await fillSignUp(page)
  await page.getByRole("button", { name: "Créer mon compte" }).click()
  await page.getByText("Ce nom est déjà pris.").waitFor()
  await page.getByLabel("Mot de passe", { exact: true }).fill("magnes")
  await hideFocus(page)
}

/** The address typed in the login page follows. */
async function forgetPassword(page: Page) {
  await page.getByLabel("E-mail").fill("camille@example.com")
  await page.getByRole("link", { name: "Mot de passe oublié ?" }).click()
  await page.getByRole("button", { name: "Envoyer le lien" }).waitFor()
}

async function fillEmailInEnglish(page: Page) {
  await speakEnglish(page)
  await page.getByLabel("E-mail").fill("camille@example.com")
  await hideFocus(page)
}

async function reachLimit(page: Page) {
  await forgetPassword(page)
  await page.getByRole("button", { name: "Envoyer le lien" }).click()
  await page.getByRole("alert").waitFor()
}

async function askForLink(page: Page) {
  await forgetPassword(page)
  await page.getByRole("button", { name: "Envoyer le lien" }).click()
  await page.getByRole("button", { name: "Renvoyer le lien" }).waitFor()
}

async function fillNewPassword(page: Page) {
  await page
    .getByLabel("Nouveau mot de passe", { exact: true })
    .fill("motdepasse")
  await hideFocus(page)
}

async function changePassword(page: Page) {
  await fillNewPassword(page)
  await page.getByRole("button", { name: "Changer le mot de passe" }).click()
  await page
    .getByRole("link", { name: "Retour à la connexion" })
    .or(page.getByRole("status"))
    .waitFor()
  await page.mouse.move(0, 0)
}

async function confirmEmail(page: Page) {
  await page.getByRole("button", { name: "Confirmer mon adresse" }).click()
  await page.getByRole("main").getByRole("link").waitFor()
}

/** From the settings themselves: a click on the band opens the same thing. */
async function fixEmail(page: Page) {
  await page
    .getByRole("main")
    .getByRole("link", { name: "Corriger l'adresse" })
    .click()
  await waitForOpening(page)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.mouse.move(0, 0)
}

async function showMine(page: Page) {
  await page.getByRole("radio", { name: "À moi" }).click()
  await page.getByText("Copier le repas").waitFor({ state: "detached" })
  await page.mouse.move(0, 0)
}

async function deletePost(page: Page) {
  await page.getByRole("button", { name: "Supprimer" }).click()
  await page.getByRole("alertdialog").waitFor()
  await page.getByRole("dialog").waitFor({ state: "detached" })
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function sendEmptyPost(page: Page) {
  await page.getByRole("button", { name: "Envoyer" }).click()
  await page.getByText("Il faut un titre.").waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function sendEmptyEntry(page: Page) {
  await waitForOpening(page)
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await page.getByText("Réponds à au moins une question.").waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

/** An admin takes the post while the form is open. */
async function saveTooLate(page: Page) {
  await page.getByRole("button", { name: "Enregistrer" }).waitFor()
  await page.route("http://localhost:8100/api/v1/feedback/*", (route) =>
    route.request().method() === "PATCH"
      ? route.fulfill({ status: 409, json: { code: "feedback_locked" } })
      : route.fulfill({
          json: {
            ...POSTS.find(({ title }) => title === MY_IDEA),
            status: "in_progress",
          },
        })
  )
  await page.getByRole("button", { name: "Enregistrer" }).click()
  await page.getByRole("alert").waitFor()
  await page.mouse.move(0, 0)
}

async function declinePost(page: Page) {
  const dialog = page.getByRole("dialog")
  await waitForOpening(page)
  await dialog.getByRole("radio", { name: /Abandonné|Declined/ }).click()
  await dialog
    .getByRole("textbox")
    .fill(
      "Le site suit ce que tu manges et ce que tu prends. Pour les courses, il existe déjà de bonnes applis."
    )
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function declinePostInEnglish(page: Page) {
  await speakEnglish(page)
  await declinePost(page)
}

async function openMenu(page: Page) {
  await page.getByRole("button", { name: "Ouvrir le menu du profil" }).click()
  await page.getByText("camille@example.com").waitFor()
  // The mockups never show what is under the mouse.
  await page.mouse.move(0, 0)
}

async function chooseLegDay(page: Page) {
  const day = page.getByRole("radio", { name: LEG_DAY.name })
  await day.click()
  // On a phone, the mockup did not scroll to it.
  await day.evaluate((chosen) => (chosen.parentElement!.scrollLeft = 0))
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function openCreate(page: Page) {
  await page.getByRole("button", { name: "Créer" }).click()
  await page.getByRole("menuitem", { name: "Un repas" }).waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function openCard(page: Page, name: string) {
  await page.getByRole("main").getByRole("link", { name }).click()
  await page.getByRole("dialog").waitFor()
  await page.mouse.move(0, 0)
}

async function openEnglishMenu(page: Page) {
  await openMenu(page)
  // While it opens, a click would first scroll the page.
  await waitForOpening(page, "menu")
  await page.getByRole("menuitemradio", { name: "EN" }).click()
  await page.mouse.move(0, 0)
}

async function speakEnglish(page: Page) {
  await page.evaluate(() => localStorage.setItem("wdawt-language", "en"))
  await page.reload()
}

async function fillSupplement(page: Page) {
  await page.getByRole("link", { name: "Ajouter un complément" }).click()
  await waitForOpening(page)
  await page.getByLabel("Nom").fill("Probiotiques")
  await page.getByRole("button", { name: "Une fois de plus" }).click()
  await page.getByRole("button", { name: "samedi" }).click()
  await page.getByRole("button", { name: "dimanche" }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function openImages(page: Page) {
  await fillSupplement(page)
  await seeImages(page)
}

async function seeImages(page: Page) {
  await page.getByRole("button", { name: "Choisir parmi les images" }).click()
  await page.getByRole("button", { name: "Créatine" }).waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function searchImage(page: Page, query: string) {
  await openImages(page)
  await page.getByLabel("Rechercher une image").fill(query)
  await hideFocus(page)
}

async function addSupplement(page: Page) {
  await fillSupplement(page)
  await page.getByRole("button", { name: "Ajouter le complément" }).click()
  await page.getByRole("button", { name: "Noter un achat" }).waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function openNotifications(page: Page) {
  await page.getByRole("button", { name: /^Notifications, / }).click()
  await page.getByRole("dialog").waitFor()
  await page.mouse.move(0, 0)
}

async function waitForStock(page: Page) {
  await page.getByRole("dialog").getByLabel("Quantité").waitFor()
}

async function openEdit(page: Page, name: string) {
  await openCard(page, name)
  await page.getByRole("link", { name: "Modifier", exact: true }).click()
  await page.getByLabel("Nom").waitFor()
  await page.mouse.move(0, 0)
}

async function searchFood(page: Page) {
  await page.getByRole("link", { name: "Créer un repas" }).click()
  await waitForOpening(page)
  await page.getByLabel("Aliments").fill("poulet filet")
  await page.getByRole("option", { name: "Poulet" }).first().waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function sendEmptyMeal(page: Page) {
  await page.getByRole("link", { name: "Créer un repas" }).click()
  await page.getByRole("button", { name: "Créer le repas" }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function duplicateChicken(page: Page) {
  await openCard(page, CHICKEN)
  await page.getByRole("link", { name: "Dupliquer" }).click()
  await page.route("**/users/me/meals", (route) =>
    route.fulfill({ json: [...MY_MEALS, CHICKEN_COPY] })
  )
  await page.route("**/users/me", (route) =>
    route.fulfill({ json: { ...demo.me, meals_count: MY_MEALS.length + 1 } })
  )
  await page.getByRole("button", { name: "Créer le repas" }).click()
  await page.getByRole("button", { name: "Voir" }).waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

/** « Créer » under a search that found nothing. */
async function fillFood(page: Page) {
  await page.getByRole("link", { name: "Créer un repas" }).click()
  await waitForOpening(page)
  await page.getByLabel("Aliments").fill("kéfir")
  await page.getByRole("option", { name: "Créer « kéfir »" }).click()
  await page.getByRole("radio", { name: "100 ml" }).click()
  await page.getByLabel("Calories").fill("51")
  await page.getByLabel("Glucides").fill("4,5")
  await page.getByLabel("Protéines").fill("3,3")
  await page.getByLabel("Lipides").fill("2")
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function openFoods(page: Page) {
  await page.getByRole("link", { name: "Mes aliments" }).click()
  await page.getByRole("cell", { name: "62 kcal" }).waitFor()
  await page.mouse.move(0, 0)
}

async function deleteSkyr(page: Page) {
  await openFoods(page)
  await page.getByRole("button", { name: "Supprimer Skyr nature" }).click()
  await page.getByRole("alertdialog").waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function openNewDay(page: Page) {
  await page.getByRole("link", { name: "Créer une journée" }).click()
  await waitForOpening(page)
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function keepOnlyWorkout(page: Page) {
  await openEdit(page, "Journée ON")
  await page.getByRole("radio", { name: "Entraînement Séance" }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function sendEmptyDay(page: Page) {
  await page.getByRole("link", { name: "Créer une journée" }).click()
  await page.getByRole("button", { name: "Créer la journée" }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function openOrder(page: Page) {
  await page.getByRole("link", { name: "Ranger" }).click()
  await page.getByRole("dialog").waitFor()
  await page.mouse.move(0, 0)
}

/** What was done the last time fills the fields in. */
async function waitForLast(page: Page) {
  await waitForOpening(page)
  await page.getByText("Dernière fois, le").first().waitFor()
}

/** A range is only for a program. */
async function validateRange(page: Page) {
  await waitForLast(page)
  await page
    .getByLabel("Répétitions, Développé couché, Back-off 1")
    .fill("8-10")
  // The first one fills the others in, and the mockup only changed this one.
  await page.getByLabel("Répétitions, Développé couché, Back-off 2").fill("8")
  await page.getByRole("button", { name: "Valider la séance" }).click()
  await page.getByRole("alert").waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function deleteLog(page: Page) {
  await waitForOpening(page)
  await page.getByRole("button", { name: "Supprimer" }).click()
  await page.getByRole("alertdialog").waitFor()
  await page.getByRole("dialog").waitFor({ state: "detached" })
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function sendEmptyWorkout(page: Page) {
  await waitForOpening(page)
  await page.getByRole("button", { name: "Créer la séance" }).click()
  await page.getByText("Ajoute au moins une tâche.").waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function addTask(page: Page) {
  await waitForOpening(page)
  await page.getByRole("button", { name: "Ajouter une tâche" }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function openTask(page: Page, name: string, action = "Modifier") {
  await waitForOpening(page)
  await page.getByRole("button", { name: `${action} ${name}` }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function openTaskInEnglish(page: Page) {
  await speakEnglish(page)
  await openTask(page, "Développé couché", "Edit")
}

async function makeDropSet(page: Page) {
  await openTask(page, "Développé militaire")
  await page.getByRole("button", { name: "Changer" }).click()
  await page.getByRole("button", { name: "Drop set" }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function sendEmptyTask(page: Page) {
  await addTask(page)
  await page.getByRole("button", { name: "Bi-set" }).click()
  await page.getByRole("button", { name: "Ajouter à la séance" }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function nameExercise(page: Page, method: string) {
  await addTask(page)
  await page.getByRole("button", { name: method }).click()
  await page.getByRole("combobox").first().pressSequentially("dév")
  await page.getByRole("option").first().waitFor()
  // Without the focus, the names would close.
  await page.addStyleTag({ content: ":focus-visible { outline: none }" })
}

async function openExercise(page: Page, button: string) {
  await waitForOpening(page)
  // The list does not scroll to it: in the mockup, it is still at its top.
  await page
    .getByRole("button", { name: button, exact: true })
    .dispatchEvent("click")
  // The window under it has a « Fermer » too: only the focus says that the new one is there.
  await page.waitForFunction(() =>
    document
      .querySelectorAll("[role=dialog], [role=alertdialog]")[1]
      ?.contains(document.activeElement)
  )
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function mergeExercise(page: Page) {
  await openExercise(page, "Renommer Extension triceps")
  await page
    .getByLabel("Nom", { exact: true })
    .fill("Extension triceps à la poulie")
  await hideFocus(page)
}

async function askToDelete(page: Page, name: string) {
  await openCard(page, name)
  await page.getByRole("button", { name: "Supprimer" }).click()
  await page.getByRole("alertdialog").waitFor()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function chooseTheme(page: Page, theme: string) {
  await page.getByRole("radio", { name: theme }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function chooseLightInEnglish(page: Page) {
  await speakEnglish(page)
  await chooseTheme(page, "Light")
}

async function typeWrongThreshold(page: Page) {
  await page.getByLabel("Ton seuil").fill("5")
  await page.getByLabel("Ton seuil").press("Enter")
  await chooseTheme(page, "Clair")
}

async function pickCalendar(page: Page, name: RegExp) {
  // It opens another tab. The site of Outlook has nothing to do in this test.
  await page
    .context()
    .route("https://outlook.live.com/**", (route) => route.abort())
  await page.getByRole("link", { name }).click()
  await page.getByRole("button", { name: "Choisir un autre" }).waitFor()
  await page.mouse.move(0, 0)
}

async function showAddress(page: Page) {
  await page.getByRole("button", { name: "Ça ne marche pas ?" }).click()
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function changeAddress(page: Page) {
  await page.getByRole("button", { name: "Changer l'adresse secrète" }).click()
  await page.getByRole("alertdialog").waitFor()
  await page.evaluate(() => window.scrollTo(0, 0))
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

/** Some entries were written while the others could not read them. */
async function shareAgain(page: Page) {
  await page.getByRole("switch", { name: "Partager mes fiches Santé" }).click()
  await page.getByRole("alertdialog").waitFor()
  await page.evaluate(() => window.scrollTo(0, 0))
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

async function deleteAccount(page: Page) {
  await page.getByRole("button", { name: "Supprimer mon compte" }).click()
  await page.getByRole("alertdialog").waitFor()
  await page.evaluate(() => window.scrollTo(0, 0))
  await hideFocus(page)
  await page.mouse.move(0, 0)
}

/** The mockups never show which field has the focus. */
async function hideFocus(page: Page) {
  await page.locator(":focus").blur()
}

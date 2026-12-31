# Working rules

Front end of WDAWT (_What Drugs Are We Taking_), a site to share and track **food supplements**, the meals that go with them, the workouts, and the days that hold them. The name is a joke: in the code, the word is always `supplement`, never `drug`.

The API lives in [WDAWT/back](https://github.com/WDAWT/back). Its `CLAUDE.md` says how we work, and it applies here too: who does what, branches, pull requests, code and documentation in English, answers to the maintainer in French, no secret in the repository. This file only adds what is specific to the front end. The lots are in the issues of this repository (milestone `v0.9`).

## Decisions

The maintainer made these choices after the specification was written. They replace what `design/SPEC.md` says:

- **Look.** The compact layout of direction B with the emerald colours of direction C, chosen among the first mockups on December 24, 2026. Everything in `design/` already follows it.
- **Address of the API.** Browsers call it directly, at its own address. The container receives it in `API_URL` and gives it to the site in `/config.js`: the same image serves `dev` and `prod`.
- **No demo mode.** `design/demo.json` only answers in the tests that compare the screens with their pictures.
- **Photos** are shrunk in the browser before they are sent.
- **Images of the site.** The repository of the API holds them, and the API serves them and finds the one of a name. Nothing here has a copy, except those that the mockups show, in `design/images`.
- **Fields** have a text of 16px on touch screens, not 15px: Safari on iPhone zooms into smaller ones.
- **Leaving a form** in which something was typed asks for a confirmation, with the Back button too.
- **Search engines** must not index the site.
- **Order of work.** The lots of the issues replace section 9: delivery comes first, and accounts before browsing.
- **Versions.** One version for each feature: v0.1.0 for the supplements, v0.2.0, _Full Diet_, for the meals and the diet days, v0.3.0 for the ideas and the bugs, the forgotten password and the confirmation of an address, v0.4.0 for the health entries, v0.5.0 for the workouts and the kinds of days, v0.6.0 for the restock e-mails and the calendar, v0.7.0 for the exercises, the validated workouts and the charts. v0.7.2 corrects it, and lets a meal count its foods in pieces. v0.8.0 is for the weekdays of a supplement, the weight and the charts of the health entries. v0.9.0 gives an image to every supplement.
- **Pull requests.** Each version is delivered in a single pull request per repository, with one commit for each issue.

Do not change the repository of the API from here: tell the maintainer what is missing.

## The design is decided

`design/` holds the mockups of every screen. Reproduce them, do not reinterpret them: a screenshot of the site and its mockup should look the same.

| You need                                                         | Open                                                     |
| ---------------------------------------------------------------- | -------------------------------------------------------- |
| what a screen does, its address, its API calls, its other states | `design/SPEC.md`                                         |
| what it looks like                                               | `design/screens/<name>.png`                              |
| its structure and its exact sizes                                | `design/html/<name>.html`, with `design/html/mockup.css` |
| a colour, a text size, a radius, the shadow                      | `design/theme.css`                                       |
| a text, in French or in English                                  | `design/locales/fr.json` and `en.json`                   |
| the data of the mockups, as the API sends it                     | `design/demo.json`, with `design/images`                 |
| to click through the screens, as they were in v0.7               | `design/prototype.html`, in a browser                    |

- Read `design/SPEC.md` in full before the first line of code. Before building a screen, open all its `.png` and `.html` files.
- Never guess a size or a colour from a picture: read it in `mockup.css`.
- The HTML and `mockup.css` are there to be read, not copied. Build the same result with shadcn/ui and Tailwind.
- `design/` is the reference: never change it to match the code. Prettier, ESLint and Tailwind ignore it.
- Add nothing that the mockups or the specification do not contain: no other chart, no gradient, no extra animation, no other colour. When something is missing or contradictory, ask the maintainer.

## Checking a screen

A screen is finished only when `npm run screens` finds the same pixels on the site and on each of its pictures: light and dark, computer and phone. CI runs it too.

1. Add the picture to `screens/screens.spec.ts`, with the address given in the specification and the way to the same state. Add to `ANSWERS` every call that the page needs, from `design/demo.json`. Only what cannot be the same is left out, with the reason beside it. It is December 24, 2026, 14:30 in Paris.
2. Run the command. It saves the site in `.screens/`, which Git ignores, with every pixel that differs in red or orange.
3. Open the images and write down every difference: position, size, spacing, colour, weight, icon, text.
4. Fix them and compare again, until nothing is left on the list. Never make the comparison more tolerant to get there: only `faint` may accept a few pixels, with the reason beside it. The edges of photos are the only exception, because Chromium draws them in two ways. When a mockup draws an icon in one stroke and Lucide in several, add the icon to `joinStrokes`, and to `ROUNDED` when the mockup only rounds its numbers. When Lucide has another drawing, put the one of the mockup in `src/components/icons.tsx`.
5. In the pull request, say what still differs and why.

## Stack

Vite, React, TypeScript in strict mode, Tailwind CSS 4 and shadcn/ui are the maintainer's choice. For the rest, start with this list and ask before adding to it: React Router, TanStack Query, openapi-typescript with openapi-fetch, React Hook Form with Zod, i18next with react-i18next, Lucide icons, MSW, Vitest with Testing Library, and Playwright. Use the latest stable versions.

## Code

- **Components.** Always start from a shadcn/ui component. Give it the sizes, radii and variants of the mockups once, in `src/components/ui`. Pages only arrange components.
- **Colours.** Only the tokens of `theme.css`, such as `bg-card` or `text-muted-foreground`. No hexadecimal value, no Tailwind palette such as `bg-emerald-600`, and no `dark:` colour: the tokens already change with the theme.
- **Texts.** None in the components: they all come from `src/locales`, where both files always have the same keys.
- **API.** Its types are generated, never written by hand. Data from the server only lives in TanStack Query.
- **Dialogs.** What is open is in the address, and `src/lib/opened.ts` reads and writes it. A step of a form has no address: it says with `useOpened` what the Back button does. The arrow and « Annuler » go back to the window under this one, the cross and Escape close them all.
- **Way back.** Every page has its arrow, `src/components/back-link.tsx`, just above its title. `src/lib/visits.ts` finds the page one comes from: a new page only gives its name there.
- **Health.** Only the owner of an entry changes it: an admin has no more rights than any member. « No answer » is never shown as 0. Their charts are only for their owner, even when the entries are shared.
- **Training.** A workout is a programme. What was really done is a validated workout, and never changes it. Only its owner sees it, with their exercises and their charts: nothing of them on a public page. A task goes in words with `src/lib/task.ts`, everywhere the same. A day whose workout is deleted keeps its kind and its time.
- **Calendar.** The site never calls Apple or Microsoft: `src/lib/calendar.ts` only builds links to them. The token of an address gives the list of a member to anyone who has it: it follows `#`, and never goes in a log or in an example.
- **Charts.** The API computes every number. `src/lib/chart-drawing.ts` finds where it goes, `src/lib/chart.ts` says it in words, and divs and small SVGs draw it: no chart library. The health entries have their own `health-chart*.ts` beside them, and share the drawing, the cards, the form and the page: change them in one place. One scale only holds one unit. Kilos of several exercises are never added up, and the volume is a number of sets.
- **Nutrition.** Totals come from the API. The browser only computes the lines of a table and the total of a form, with `src/lib/nutrition.ts`. Round once, to show a figure.
- **Session.** `src/api/session.ts` is the only file that knows the tokens. A page that needs an account gets the handle `MEMBERS_ONLY` in `src/router.tsx`, and nothing else.
- **Rules.** Doses in words, stock levels, nutrition, dates and numbers are pure functions in `src/lib`, with unit tests that cover the tables of the specification.
- **Accessibility.** Everything works with the keyboard, the focus stays visible, every field has a label and every icon button a name.

`npm run format:check`, `lint`, `typecheck`, `test`, `build`, `test:e2e` and `screens` stay green.

## Delivery

`docker compose up` is always enough to test the current branch, with a pinned version of the API. When a lot needs a newer one, change its tag in `docker-compose.yml`, start it and run `npm run api:types`. `docs/deployment.md` and `docs/github-settings.md` hold the rest.

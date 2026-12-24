# Specification

What each screen does, what it asks the API and how it behaves. The sizes that are not here are in `html/mockup.css`. The look is the emerald one, direction C of the maintainer's mockups.

It was written for the API at commit [`411617a`](https://github.com/WDAWT/back/commit/411617a) of `develop`. When the API has changed since, the API is right: say so to the maintainer before building the screen.

1. [Screens](#1-screens)
2. [Addresses](#2-addresses)
3. [Foundations](#3-foundations)
4. [Shared pieces](#4-shared-pieces)
5. [Pages](#5-pages)
6. [Rules](#6-rules)
7. [API](#7-api)
8. [States without a picture](#8-states-without-a-picture)
9. [Order of work](#9-order-of-work)

## 1. Screens

Each name is a picture in `screens/` and a page in `html/`. They all show the site for Camille on December 24, 2026, with the data of `demo.json`. The language is French unless stated otherwise.

| Name | Address | State | Theme | Size |
|---|---|---|---|---|
| `login-light` | `/login` | Visitor | light | 1440 × 900 |
| `login-error-light` | `/login` | After a refused login (`wrong_credentials`) | light | 1440 × 900 |
| `login-dark` | `/login` | Visitor | dark | 1440 × 900 |
| `register-errors-light` | `/register` | After a refused registration (`username_taken`) and a password that is too short | light | 1440 × 900 |
| `register-dark` | `/register` | Visitor | dark | 1440 × 900 |
| `home-light` | `/` | Logged in | light | 1440 × 900 |
| `home-dark` | `/` | Logged in | dark | 1440 × 900 |
| `home-visitor-light` | `/` | Visitor: no profile menu, no bell | light | 1440 × 900 |
| `profile-menu-light` | `/` | Click the avatar | light | 1440 × 900 |
| `notifications-dark` | `/` | Click the bell | dark | 1440 × 900 |
| `public-profile-light` | `/users/:userId` | Théo's page, as Camille | light | 1440 × 960 |
| `public-profile-dark` | `/users/:userId` | Théo's page, as Camille | dark | 1440 × 960 |
| `public-profile-admin-light` | `/users/:userId` | Théo's page, as an admin: adds the button that deletes the account | light | 1440 × 900 |
| `supplement-public-light` | `/users/:userId?supplement=:id` | Click a card of Théo's page | light | 1440 × 900 |
| `supplement-public-dark` | `/users/:userId?supplement=:id` | Click a card of Théo's page | dark | 1440 × 900 |
| `my-profile-light` | `/me` | Camille's own page | light | 1440 × 1030 |
| `my-profile-dark` | `/me` | Camille's own page | dark | 1440 × 1030 |
| `my-profile-english-light` | `/me` | In English, with the profile menu open | light | 1440 × 900 |
| `my-profile-empty-light` | `/me` | New account: no picture, no cover, no supplement, reminders off, bell open | light | 1440 × 900 |
| `supplement-mine-light` | `/me?supplement=:id` | Click one of your cards | light | 1440 × 900 |
| `supplement-stock-light` | `/me?supplement=:id&tab=stock` | Second tab | light | 1440 × 900 |
| `supplement-stock-low-dark` | `/me?supplement=:id&tab=stock` | A supplement that runs out within 7 days | dark | 1440 × 900 |
| `supplement-stock-first-light` | `/me?supplement=:id&tab=stock` | No purchase yet, and a supplement without a picture | light | 1440 × 900 |
| `supplement-add-light` | `/me?add` | The « + » card, or the profile menu. Shown while typing | light | 1440 × 1040 |
| `supplement-edit-dark` | `/me?edit=:id` | « Modifier » in the sheet. The unit is locked: it has purchases | dark | 1440 × 1100 |
| `supplement-delete-light` | `/me` | « Supprimer » in the sheet | light | 1440 × 900 |
| `supplement-added-toast-light` | `/me` | Just after adding a supplement | light | 1440 × 900 |
| `settings-light` | `/settings` | Whole page | light | 1440 × 1850 |
| `settings-dark` | `/settings` | Whole page | dark | 1440 × 1850 |
| `account-delete-light` | `/settings` | Last button of the page | light | 1440 × 900 |
| `mobile-login-light` | `/login` | Visitor | light | 390 × 844 |
| `mobile-home-dark` | `/` | Logged in | dark | 390 × 844 |
| `mobile-profile-menu-light` | `/` | Tap the avatar | light | 390 × 844 |
| `mobile-notifications-light` | `/` | Tap the bell | light | 390 × 844 |
| `mobile-public-profile-light` | `/users/:userId` | Théo's page | light | 390 × 844 |
| `mobile-supplement-public-dark` | `/users/:userId?supplement=:id` | Tap a card: the sheet comes from the bottom | dark | 390 × 844 |
| `mobile-my-profile-light` | `/me` | Whole page | light | 390 × 2400 |
| `mobile-my-profile-dark` | `/me` | Whole page | dark | 390 × 2400 |
| `mobile-supplement-stock-low-light` | `/me?supplement=:id&tab=stock` | A supplement that runs out within 7 days | light | 390 × 844 |
| `mobile-supplement-add-dark` | `/me?add` | The form takes the whole screen | dark | 390 × 844 |
| `mobile-settings-light` | `/settings` | Whole page | light | 390 × 2240 |

In the pictures of dialogs and menus, the page behind stops at the bottom of the window. The site scrolls normally.

## 2. Addresses

| Address | Page | Who |
|---|---|---|
| `/` | Members | everyone |
| `/login`, `/register` | Log in, sign up | visitors. Someone already logged in goes to `/` |
| `/users/:userId` | Public profile | everyone. Your own goes to `/me` |
| `/me` | My profile | logged in |
| `/settings` | Edit my profile | logged in |
| anything else | Page not found | everyone |

What is open on a profile is in the address, so that a link can be shared and the Back button closes it:

- `?supplement=:id` opens the sheet of a supplement, and `&tab=stock` its second tab (`/me` only);
- `?add` opens the empty form, and `?edit=:id` the filled one (`/me` only).

A visitor who opens a page for members goes to `/login?next=…`, then comes back.

## 3. Foundations

### Text

Figtree everywhere. `text-base` is 15px here. `font-strong` (650) and the other names below come from `theme.css`.

| Role | Classes | On a phone |
|---|---|---|
| Site name on the login page | `text-5xl font-bold` | hidden |
| Days left on a card | `text-days font-bold` | |
| Title of a page, title of the login forms | `text-3xl font-bold` | 26px, 30px in the forms |
| Name on a profile | `text-2xl leading-[1.2] font-bold tracking-[-0.02em]` | |
| Name in the sheet | `text-2xl font-bold` | 22px |
| Figures of the stock tab | `text-figure font-bold` | 19px |
| Title of a dialog | `text-xl font-strong` | |
| Name of a member, of the site in the bar, dose in the sheet | `text-lg`, `font-strong` or `font-bold` for the site | 16px for a member |
| Section title in the settings, title of the notifications | `text-heading font-strong` | |
| Name on a supplement card | `text-name font-strong` | 16px |
| Buttons, fields, menus, descriptions | `text-base`, `font-semibold` in buttons, `font-medium` in the menu | |
| Labels, second lines, stock on a card, table headers | `text-sm`, `font-semibold` for labels | |
| Hints and errors under a field, strength on a card | `text-hint` | |
| Chips | `text-xs font-semibold` | |

### Sizes

- Buttons, fields and icon buttons are 44px high, and 48px in the login forms.
- `rounded-lg` for buttons and fields, `rounded-md` for the lines of a menu and the choices of a segmented control, `rounded-tile` for tiles, menus and popovers, `rounded-panel` for member cards and settings panels, `rounded-card` for supplement cards, `rounded-photo` for the photo and the tile they hold, `rounded-cover` for the card of a profile, `rounded-dialog` for dialogs.
- A page is 1208px wide at most, with 24px on each side and 40px above. The settings stop at 980px. On a phone: 16px and 26px.
- 20px between cards, 12px on a phone.
- Cards and panels have a border and no shadow. `shadow-lift` is only for what floats: menus, popovers, dialogs and toasts.
- Icons come from Lucide, 18px with a stroke of 1.8, and 20px in icon buttons. In the HTML, `data-lucide` gives their name.

### Phone

The phone layout applies below 768px (`md`). What changes, besides the sizes:

- the bar shows « WDAWT » instead of the full name;
- members are in two columns, supplements in one on most phones;
- the card of a profile comes above the supplements instead of beside them;
- the sheet of a supplement comes from the bottom, and its form takes the whole screen;
- in the login pages, the strip of capsules replaces the left half.

### Languages and theme

- French and English change everything at once, without reloading, dates and numbers included. `<html lang>` follows.
- First visit: French if the browser is in French, English otherwise. The theme is the one of the system.
- The API stores neither: keep the language and the theme (`light`, `dark` or `system`) in `localStorage`. Apply the theme before the first paint, so that the page never flashes.
- What users write, such as names or descriptions, is never translated.

### Motion

Only the opening and closing that shadcn/ui components already have. Nothing moves by itself, and nothing moves at all with `prefers-reduced-motion`.

## 4. Shared pieces

### Week rack

The signature of the site, on every supplement: seven capsules for the seven days of the week. The first `days_per_week` are full (`bg-pill`), the others empty (`bg-pill-empty`, or `bg-pill-empty-deep` on a `bg-muted` surface). A full capsule is cut into as many equal parts as `intakes_per_day`, 4 at most.

| | Capsule | Between capsules | Between parts |
|---|---|---|---|
| on a card | 10 × 28px | 3.5px | 2px |
| in the sheet and the form | 17 × 44px | 6px | 3px |

It is hidden from screen readers: the words beside it say the same thing.

### Capsule pattern

Two-tone capsules, for the login pages and for profiles without a cover. Each pair of digits gives one capsule: `12` is `bg-art-1` above `bg-art-2`. The order is fixed, never random, and the pattern is hidden from screen readers.

| Where | Layout | Pairs |
|---|---|---|
| Login, left half | 7 columns, 148px high, 14px and 18px apart, the first row cut by the top of the window | `12 43 15 31 24 53 13 34 21 42 13 25 41 32 51 23 34 12 45 13 21 14 35 23 41 12 53 31` |
| Login on a phone | 9 columns, 104px high, 8px apart | `12 45 15 51 24 21 42 14 25` |
| Default cover | columns of 56px or more, 132px high, 12px and 16px apart, the first row cut | `42 34 24 43 34 42 23 34 42 43 24 43 32 24 42 34 24 43 24 42 34 42 43 24 32 42 34 24 43 42 34 24 23 43` |

The only page with the default cover, `my-profile-empty-light`, hides it behind the notifications. To see it, open its HTML and remove the popover.

### Avatar

The picture, or the first letter of the username on `bg-accent`. It measures 40px in the bar and the menu, 96px on a member card, 104px on a profile with a 6px border of the card colour (5px on a phone), and 76px in the settings.

### Navigation bar

`DropdownMenu`, `Popover`, `Button`, `ToggleGroup`. It scrolls with the page.

- **Left:** the avatar, which opens the profile menu, then the bell, which opens the notifications.
- **Centre:** the logo (`images/logo.svg`, drawn with `--primary` and `--pill-soft`) and the name of the site, which lead to `/`.
- **Right:** a moon in light mode or a sun in dark mode, which changes the theme.
- **Visitor:** « Se connecter » and « Créer un compte » on the left, the language button and the theme on the right.

The profile menu holds the avatar, the username and the e-mail address, then: view my profile, edit my profile, add a supplement, the language, and log out, which leads to `/login`. Choosing a language keeps the menu open.

### Notifications

- The number on the bell is `unread`, or « 9+ » above 9, and disappears at 0.
- The list goes from the newest to the oldest and scrolls inside the popover when it is long. Load 20 of them, then « Voir plus » while `total` is larger.
- Each one shows its title, its text, its age, and a bin that deletes it at once. An unread one also has a dot, a tick to mark it as read, the link to buy again (`purchase_url`, in a new tab) and the code to copy (`affiliate_code`). The link and the code are only there when the API gives them.
- Clicking the text marks it as read and opens `/me?supplement=:supplement_id&tab=stock`.
- « Tout marquer comme lu » is only there when something is unread. The API has no route for it: send one `PATCH` for each unread notification.
- Ask again when the popover opens, when the window gets the focus back and every 5 minutes.
- **Language.** The API writes the title and the text in French. In French, show them as they are. In English, when `supplement_id` is set, write `notifications.reminderTitle` with the name of the supplement and `notifications.reminderText`. Otherwise, show the French text with `lang="fr"`.
- **Empty list.** The text depends on `restock_reminders_enabled`. When it is off, a button turns the reminders on.

### Supplement card

The whole card is one link, whose border becomes `pill-soft` on hover. From top to bottom:

- The photo, 60px wide, or a `pill-bottle` icon on `bg-muted` without `image_url`. On its right, the name, then `strength` if there is one, on two lines at most.
- A tile. On your own profile, the stock (section 6): the days left in large figures, then what is left and when it ends. On the others, `timing` on `bg-muted` if there is one.
- The week rack, then the dose in words (section 6), at the bottom of the card.

### Supplement sheet

`Dialog` of 880px at most on a computer, `Drawer` from the bottom on a phone. On the left, the photo and the dose. On the right:

- **For everyone:** the name, `strength`, `timing` and `description` (keep its line breaks). A button opens `purchase_url` in a new tab and names the shop: the host without `www.`. The code is copied on click, and its icon becomes a tick for 2 seconds.
- **For its owner:** two tabs, the details above and the stock. A card opens the stock tab directly when the stock is not `ok` (section 6). At the bottom: delete and edit.
- **For an admin,** on someone else's supplement: delete, at the bottom.

The stock tab holds:

- two tiles, what is left and when it runs out, coloured as section 6 says, or a sentence before the first purchase;
- a form to add a purchase. The date is today at first, and never later. The quantity is the one of the last purchase, or nothing the first time;
- the purchases, from the latest to the oldest, each with a bin. Deleting one shows a toast with « Annuler », which records it again;
- a line that says whether the reminders are on. When they are off, a button turns them on.

### Supplement form

`Dialog` of 720px at most, the whole screen on a phone. The title and the buttons stay in view while the fields scroll.

| Field | Sent as | Rule |
|---|---|---|
| Photo | its own request, see section 7 | JPEG, PNG or WebP, 5 MB at most |
| Name | `name` | required, 100 characters at most |
| Strength | `strength` | 100 characters at most |
| Amount | `dose_amount` | required, more than 0, 3 decimals at most. Accept both the comma and the point |
| Unit | `dose_unit` | `capsule`, `tablet`, `gram`, `milliliter`, `scoop`, `drop` or `sachet` |
| Times a day | `intakes_per_day` | from 1 to 100, with minus and plus |
| Days a week | `days_per_week` | from 1 to 7 |
| When you take it | `timing` | 200 characters at most |
| Where to buy | `purchase_url` | an address in `http://` or `https://` |
| Affiliate code | `affiliate_code` | 100 characters at most |
| Description | `description` | 2000 characters at most |

- An empty form starts with 1 capsule, once a day, every day.
- The week rack and the dose in words follow what is typed.
- When editing, a line says that the new dose starts today. The unit is locked once there is a purchase, that is when `estimated_stock` is not `null`.
- A click outside does not close the form once something was typed.

### Confirmations and toasts

- `AlertDialog` before deleting a supplement, an account, or your own account. Nothing else asks for a confirmation.
- Toasts stay at the bottom right for 4 seconds, or 6 when they have a button, with a tick on `bg-foreground`.

## 5. Pages

### Log in and sign up

Two halves on a computer. The language and the theme can be changed at the top right.

- Signing up logs in directly. Both lead to `next`, or to `/`.
- « Voir les membres sans me connecter » leads to `/`.
- Errors appear under the field they are about (section 7). There is no « forgotten password » link: the API handles it in a later version.

### Members

- All the users, sorted by the API, with their total number beside the title. Load 48, then « Voir plus » while there are more.
- A card shows the avatar and the username, because the API gives nothing else. Yours has a chip, and leads to `/me`.

### Public profile

- On the left, the card of the profile, 296px wide: the cover or the capsule pattern, the avatar, the username and the number of supplements. On the right, the cards of the supplements.
- At the bottom of the card of the profile, an admin can delete the account, and then goes back to `/` with the toast `profile.accountDeleted`.

### My profile

- The same page with your stock. The card of the profile leads to its settings. The first card of the supplements, empty with a « + », opens the form.
- After adding a supplement, a toast offers to add a purchase: it opens the stock tab of the new supplement.

### Edit my profile

| Section | What it does |
|---|---|
| Photos | Changes or removes the avatar and the cover, as soon as the file is chosen. « Retirer » is only there when there is a picture |
| Identity | Changes the username. The e-mail address cannot change |
| Password | Asks for the current one. The other devices are logged out |
| Preferences | Reminders, language and theme, applied at once |
| Delete my account | After a confirmation, forgets the session and leads to `/` |

## 6. Rules

### Dose in words

| Per day | Days a week | On a card | In the sheet and the form |
|---|---|---|---|
| 1 | 7 | 1 fois par jour | 1 fois par jour, tous les jours |
| 2 | 7 | 2 fois par jour | 2 fois par jour, tous les jours |
| 1 | 4 | 4 jours par semaine | 1 fois par jour, 4 jours par semaine |
| 2 | 5 | 2 fois par jour, 5 j/7 | 2 fois par jour, 5 jours par semaine |

Above it, the amount and its unit: « 2 gélules », « 1 goutte », « 5 g ». In English, 1 and 2 times a day are « once a day » and « twice a day » (`dose.twiceADay`).

### Stock

The API computes everything: never compute a stock in the browser. `days` is `runs_out_on` minus today, in the time zone `Europe/Paris`.

| Level | When | On the card | In the sheet |
|---|---|---|---|
| none | `runs_out_on` is `null` | no figure: « Aucun achat noté » in `muted-foreground`, « Noter un achat » in `accent-foreground`, on `bg-muted` | the sentence `stock.first` instead of the tiles |
| out | `days` ≤ 0 | « 0 j », « Reste 0 gélule », « Épuisé » on `bg-danger` | second tile on `bg-danger`: `stock.outFor`, or `stock.outToday` at 0 |
| low | from 1 to 7 | « 5 j », « Reste 10 gouttes », « Fin dans 5 jours » on `bg-warning` | second tile on `bg-warning`: « dans 5 jours » |
| ok | more than 7 | « 25 j », « Reste 50 gélules », « Fin le 18 janv. » on `bg-muted` | both tiles on `bg-muted`: « dans 25 jours » |

On the card, the whole tile takes the colour of the level. The large figure is `stock.days`, which stays at 0 once the supplement is out.

### Numbers and dates

- Use `Intl` with `fr-FR` and `en-US`. A dose keeps its decimals. What is left has none from 10 up, and one below.
- French is singular below 2, English at exactly 1. i18next follows this by itself with `_one` and `_other`.
- On a card, a date is short: « 18 janv. », « Jan 18 ». Add the year when it is more than 11 months away.
- In the sheet, a run-out date is long, with its year only when it is not the current one. A purchase always has its year.
- A notification from today says « aujourd'hui », then « il y a 2 j » up to 13 days, then its short date.
- `purchased_on` and `runs_out_on` are days, without a time. `new Date("2026-12-24")` is midnight in London, and shows the day before in America: build them from their three numbers.

## 7. API

Its routes are described at <http://localhost:8000/docs> once `docker compose up` runs in the repository of the backend. Generate the types from there: `openapi-typescript http://localhost:8000/openapi.json -o src/api/schema.d.ts`.

The site always calls `/api/v1/…` on its own address. In development, the Vite proxy sends it to `http://localhost:8000`. On the cluster, the ingress does the same. The image of the front end therefore has no address inside, and the same one serves `dev` and `prod`.

### Session

1. `register`, `login` and `PUT /users/me/password` answer with an `access_token`, valid 15 minutes, and a `refresh_token`, valid 30 days and **only once**.
2. Keep both in `localStorage`, so that the tabs share them.
3. When a request gets a 401 with the code `invalid_access_token`, renew the tokens inside `navigator.locks.request("wdawt-refresh", …)`. Once inside, read the stored tokens again: if they have changed, another tab has just renewed them, so use those. Otherwise call `POST /auth/refresh` and store the answer. Then send the first request again, once.
4. If the renewal itself gets a 401, forget the session and go to `/login?next=…` with `auth.sessionExpired`. After a network error, keep the session.
5. To log out, call `POST /auth/logout` with the refresh token, then forget the session and the cache of TanStack Query, even if the call fails. The other tabs follow, thanks to the `storage` event.

### Images

Send the file itself as the body of the `PUT`, with its own `Content-Type`: not a form. Check its type and its 5 MB before sending it. The answer gives its address, which is new each time.

To add a supplement with a photo, create it first, then send the photo. If the photo fails, the supplement stays, with the toast `supplement.photoFailed`.

### Errors

The body is always `{"code": "…", "message": "…"}`. Show `errors.<code>`, never `message`, which is in English for developers.

| Code | Where |
|---|---|
| `wrong_credentials` | under the password of the login form |
| `username_taken`, `invalid_username` | under the username |
| `email_taken`, `invalid_email` | under the e-mail address |
| `invalid_password` | under the new password |
| `wrong_password` | under the current password |
| `invalid_dose`, `dose_unit_in_use`, `invalid_purchase_url` | under the field |
| `invalid_quantity`, `future_purchase` | under the purchase form |
| `invalid_image`, `image_too_large` | under the photo |
| `invalid_input`, `validation_error` | toast |
| `forbidden`, `not_found` | toast, then refresh |
| any other code | toast with `errors.unknown` |
| no answer at all | toast with `errors.network` |

Check the same rules in the browser first, when the form is sent, to answer without waiting.

### Who calls what

| Action | Request | Then refresh |
|---|---|---|
| Members | `GET /users?limit=48&offset=…` | |
| Public profile | `GET /users/:id` and `GET /users/:id/supplements` | |
| My profile | `GET /users/me` and `GET /users/me/supplements` | |
| Add a supplement | `POST /supplements`, then `PUT /supplements/:id/image` | my supplements |
| Edit it | `PATCH /supplements/:id` with only what changed, `null` to clear a field. `PUT` or `DELETE` on its image | my supplements |
| Delete it | `DELETE /supplements/:id` | the supplements shown, notifications |
| Its purchases | `GET /supplements/:id/restocks` | |
| Add or delete one | `POST /supplements/:id/restocks`, `DELETE /restocks/:id` | its purchases, my supplements |
| Notifications | `GET /notifications?limit=20&offset=…` | |
| Mark as read, delete | `PATCH /notifications/:id/read`, `DELETE /notifications/:id` | notifications |
| Username, reminders | `PATCH /users/me` | my profile, members |
| Avatar, cover | `PUT` or `DELETE` on `/users/me/avatar` and `/users/me/background` | my profile, members |
| Password | `PUT /users/me/password` | store the new tokens |
| Delete my account | `DELETE /users/me` | |
| Delete a user, as an admin | `DELETE /users/:id` | members |

An admin is a user whose `roles` contain `admin`. The API checks it again anyway.

## 8. States without a picture

- **Loading:** a `Skeleton` with the shape of what is coming, such as cards in the same grid. The buttons that wait are disabled, with a `Spinner`, and keep their width.
- **A page that fails:** `errors.network` or `errors.unknown`, with a « Réessayer » button.
- **A profile that does not exist:** `profile.notFound…`, for a 404 and also for a 422, which the API answers when the identifier is not a UUID.
- **A public profile without supplements:** `profile.nothingYet`.
- **An unknown address:** `notFound…`, with a button to `/`.
- **Long texts:** a username is cut with an ellipsis on a card and wraps on a profile. The name of a supplement always wraps.

### Demo mode

`npm run demo` starts the site without a backend, to compare it with the pictures. MSW answers with `design/demo.json`, keeps the changes in memory until the page is reloaded, and serves `design/images` as `/demo`. Camille is logged in, and today is always December 24, 2026. None of it goes into the production build.

`demo.json` holds real answers of the API: `me`, `users`, `mySupplements` and `notifications`, then `profiles` and `supplements` for each user, and `restocks` for each supplement of Camille.

## 9. Order of work

One lot is one pull request. A lot is finished when its screens match their pictures, its tests pass, and it works in both languages, both themes and both sizes.

| Lot | Content | Pictures |
|---|---|---|
| 1. Foundations | Project, theme, languages, addresses, API client, demo mode, navigation bar and profile menu | `profile-menu-*`, `mobile-profile-menu-*` |
| 2. Browsing | Members, public profile, supplement card and sheet, page not found | `home-*`, `public-profile-*`, `supplement-public-*` |
| 3. Accounts | Log in, sign up, session shared between tabs, log out | `login-*`, `register-*`, `home-visitor-*` |
| 4. My supplements | My profile, form, photo, deletion | `my-profile-*`, `supplement-mine-*`, `supplement-add-*`, `supplement-edit-*`, `supplement-delete-*` |
| 5. Stock | Stock tab, purchases | `supplement-stock-*`, `supplement-added-toast-*` |
| 6. Notifications | Bell and list | `notifications-*` |
| 7. Settings | Photos, username, password, preferences, account deletion | `settings-*`, `account-delete-*` |
| 8. Admin | Deletion of an account or of someone's supplement | `public-profile-admin-*` |
| 9. Delivery | Image that serves the static files, CI and tags like the backend | |

The names also stand for their `mobile-` versions.

**Not in this version:** charts, search among the members, forgotten password, and a page for `POST /admin/jobs/restock-reminders`, which an admin can call from the documentation of the API.

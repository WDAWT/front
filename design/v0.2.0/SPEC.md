# Specification of v0.2.0, Full Diet

What v0.2.0 adds and changes: meals, diet days, the tabs of a profile and a new home page. Everything that is not here stays as in [`../SPEC.md`](../SPEC.md) and in the [`CLAUDE.md`](../../CLAUDE.md) of this repository.

The maintainer approved these screens on December 25, 2026. The API does not know meals yet: the calls and the shapes of [section 7](#7-api) are proposals. When the API says something else, it is right.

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

Each name is a picture in `screens/` and a page in `html/`. They all show the site for Camille on December 24, 2026 at 14:30, with the data of `demo.json`. The language is French unless stated otherwise. The fourth column compares with the picture of the same name in `../screens/`.

| Name | Address | State | Since v0.1 | Theme | Size |
|---|---|---|---|---|---|
| `login-light` | `/login` | Visitor | Changed | light | 1440 × 900 |
| `login-error-light` | `/login` | After a refused login (`wrong_credentials`) | Changed | light | 1440 × 900 |
| `login-dark` | `/login` | Visitor | Changed | dark | 1440 × 900 |
| `register-errors-light` | `/register` | After a refused registration (`username_taken`) and a password that is too short | Changed | light | 1440 × 900 |
| `register-dark` | `/register` | Visitor | Changed | dark | 1440 × 900 |
| `home-light` | `/` | Camille, who has three days. Whole page | Changed | light | 1440 × 1840 |
| `home-dark` | `/` | Whole page | Changed | dark | 1440 × 1840 |
| `home-first-light` | `/` | A member who has no day yet. Whole page | New | light | 1440 × 1450 |
| `home-visitor-light` | `/` | Visitor: no day of their own, no profile menu, no bell. Whole page | Changed | light | 1440 × 1090 |
| `home-create-light` | `/` | Click « Créer » | New | light | 1440 × 900 |
| `profile-menu-light` | `/` | Click the avatar | Changed | light | 1440 × 900 |
| `notifications-dark` | `/` | Click the bell | Changed | dark | 1440 × 900 |
| `public-profile-light` | `/users/:userId` | Théo's page, as Camille. Whole page | Changed | light | 1440 × 1000 |
| `public-profile-dark` | `/users/:userId` | Théo's page, as Camille. Whole page | Changed | dark | 1440 × 1000 |
| `public-profile-admin-light` | `/users/:userId` | Théo's page, as an admin: adds the button that deletes the account | Changed | light | 1440 × 900 |
| `public-meals-light` | `/users/:userId/meals` | Whole page | New | light | 1440 × 1090 |
| `public-meals-dark` | `/users/:userId/meals` | Whole page | New | dark | 1440 × 1090 |
| `public-days-light` | `/users/:userId/days` | Whole page | New | light | 1440 × 900 |
| `supplement-public-light` | `/users/:userId?supplement=:id` | Click a card of Théo's page | Changed | light | 1440 × 900 |
| `supplement-public-dark` | `/users/:userId?supplement=:id` | Click a card of Théo's page | Changed | dark | 1440 × 900 |
| `meal-public-light` | `/users/:userId/meals?meal=:id` | Click a meal of Théo | New | light | 1440 × 900 |
| `day-public-light` | `/users/:userId/days?day=:id` | Click a day of Théo | New | light | 1440 × 1180 |
| `my-profile-light` | `/me` | Camille's own page. Whole page | Changed | light | 1440 × 1030 |
| `my-profile-dark` | `/me` | Camille's own page. Whole page | Changed | dark | 1440 × 1030 |
| `my-profile-english-light` | `/me` | In English, with the profile menu open | Changed | light | 1440 × 900 |
| `my-profile-empty-light` | `/me` | New account: no picture, no cover, no supplement, reminders off, bell open | Changed | light | 1440 × 900 |
| `my-meals-light` | `/me/meals` | Whole page | New | light | 1440 × 1120 |
| `my-meals-empty-light` | `/me/meals` | New account, without a meal | New | light | 1440 × 700 |
| `my-days-light` | `/me/days` | Whole page | New | light | 1440 × 1200 |
| `my-days-dark` | `/me/days` | Whole page | New | dark | 1440 × 1200 |
| `my-days-english-light` | `/me/days` | In English. Whole page | New | light | 1440 × 1200 |
| `my-days-empty-light` | `/me/days` | New account, without a meal: a day needs one first | New | light | 1440 × 760 |
| `supplement-mine-light` | `/me?supplement=:id` | Click one of your cards | Changed | light | 1440 × 900 |
| `supplement-nutrition-light` | `/me?supplement=:id` | A supplement with a nutrition, used in a meal | New | light | 1440 × 900 |
| `supplement-stock-light` | `/me?supplement=:id&tab=stock` | Second tab | Changed | light | 1440 × 900 |
| `supplement-stock-low-dark` | `/me?supplement=:id&tab=stock` | A supplement that runs out within 7 days | Changed | dark | 1440 × 900 |
| `supplement-stock-first-light` | `/me?supplement=:id&tab=stock` | No purchase yet, and a supplement without a picture | Changed | light | 1440 × 900 |
| `supplement-add-light` | `/me?add` | The « + » card, « Créer » or the profile menu. Shown while typing | Changed | light | 1440 × 1080 |
| `supplement-edit-dark` | `/me?edit=:id` | « Modifier » in the sheet. The unit is locked: it has purchases, and a meal uses it | Changed | dark | 1440 × 1140 |
| `supplement-edit-nutrition-light` | `/me?edit=:id` | The same form, for a supplement with a nutrition | New | light | 1440 × 1200 |
| `supplement-delete-light` | `/me` | « Supprimer » in the sheet. A meal uses it | Changed | light | 1440 × 900 |
| `supplement-added-toast-light` | `/me` | Just after adding a supplement | Changed | light | 1440 × 900 |
| `meal-mine-dark` | `/me/meals?meal=:id` | Click one of your meals | New | dark | 1440 × 900 |
| `meal-search-light` | `/me/meals?add` | « Créer un repas », while looking for a food | New | light | 1440 × 900 |
| `meal-errors-light` | `/me/meals?add` | After « Créer le repas » on an empty form | New | light | 1440 × 900 |
| `meal-edit-light` | `/me/meals?edit=:id` | « Modifier » in the meal | New | light | 1440 × 1040 |
| `meal-delete-light` | `/me/meals` | « Supprimer » in a meal that days use | New | light | 1440 × 900 |
| `meal-added-toast-light` | `/me/meals` | Just after duplicating a meal | New | light | 1440 × 900 |
| `food-add-light` | `/me/meals?add` | « Créer » under a search that found nothing. Shown while typing | New | light | 1440 × 900 |
| `foods-light` | `/me/meals?foods` | « Mes aliments » | New | light | 1440 × 900 |
| `food-delete-light` | `/me/meals?foods` | The bin of a food that a meal uses | New | light | 1440 × 900 |
| `day-mine-dark` | `/me/days?day=:id` | Click one of your days | New | dark | 1440 × 1180 |
| `day-errors-light` | `/me/days?add` | After « Créer la journée » on an empty form | New | light | 1440 × 900 |
| `day-edit-light` | `/me/days?edit=:id` | « Modifier » in the day, or on the home page | New | light | 1440 × 1040 |
| `day-delete-light` | `/me/days` | « Supprimer » in the day | New | light | 1440 × 900 |
| `days-reorder-light` | `/me/days?reorder` | « Ranger » | New | light | 1440 × 900 |
| `settings-light` | `/settings` | Whole page | Changed | light | 1440 × 1850 |
| `settings-dark` | `/settings` | Whole page | Changed | dark | 1440 × 1850 |
| `account-delete-light` | `/settings` | Last button of the page | Same | light | 1440 × 900 |
| `mobile-login-light` | `/login` | Visitor | Same | light | 390 × 844 |
| `mobile-home-light` | `/` | Whole page | New | light | 390 × 3340 |
| `mobile-home-dark` | `/` | Logged in | Changed | dark | 390 × 844 |
| `mobile-profile-menu-light` | `/` | Tap the avatar | Changed | light | 390 × 844 |
| `mobile-notifications-light` | `/` | Tap the bell | Changed | light | 390 × 844 |
| `mobile-public-profile-light` | `/users/:userId` | Théo's page | Changed | light | 390 × 844 |
| `mobile-public-days-light` | `/users/:userId/days` | Whole page | New | light | 390 × 1150 |
| `mobile-supplement-public-dark` | `/users/:userId?supplement=:id` | Tap a card: the sheet comes from the bottom | Changed | dark | 390 × 844 |
| `mobile-meal-public-light` | `/users/:userId/meals?meal=:id` | Tap a meal: the sheet comes from the bottom | New | light | 390 × 844 |
| `mobile-my-profile-light` | `/me` | Whole page | Changed | light | 390 × 1840 |
| `mobile-my-profile-dark` | `/me` | Whole page | Changed | dark | 390 × 1840 |
| `mobile-my-meals-light` | `/me/meals` | Whole page | New | light | 390 × 2170 |
| `mobile-my-days-dark` | `/me/days` | Whole page | New | dark | 390 × 1770 |
| `mobile-supplement-stock-low-light` | `/me?supplement=:id&tab=stock` | A supplement that runs out within 7 days | Same | light | 390 × 844 |
| `mobile-supplement-add-dark` | `/me?add` | The form takes the whole screen | Changed | dark | 390 × 844 |
| `mobile-meal-search-dark` | `/me/meals?add` | The form takes the whole screen, while looking for a food | New | dark | 390 × 844 |
| `mobile-meal-edit-light` | `/me/meals?edit=:id` | The whole form | New | light | 390 × 1230 |
| `mobile-food-add-light` | `/me/meals?add` | « Créer » under a search that found nothing. Shown while typing | New | light | 390 × 844 |
| `mobile-day-mine-dark` | `/me/days?day=:id` | Tap one of your days: the sheet comes from the bottom | New | dark | 390 × 844 |
| `mobile-day-edit-light` | `/me/days?edit=:id` | The whole form | New | light | 390 × 1240 |
| `mobile-settings-light` | `/settings` | Whole page | Changed | light | 390 × 2264 |

In the pictures of dialogs and menus, the page behind stops at the bottom of the window. The site scrolls normally.

`later/` holds two pictures that are **not to build**. They show where training and health could go one day, so that nothing built now stands in their way.

## 2. Addresses

| Address | Page | Who |
|---|---|---|
| `/` | Home: my day, the latest days of the members, then the members | everyone. A visitor has no « Ma journée » |
| `/users/:userId/meals`, `/users/:userId/days` | The new tabs of a public profile | everyone. Your own lead to `/me/meals` and `/me/days` |
| `/me/meals`, `/me/days` | The new tabs of my profile | logged in |

`/users/:userId` and `/me` stay the addresses of the supplements. What is open is still in the address, so that a link can be shared and the Back button closes it:

| Tab | Address | What it opens |
|---|---|---|
| Meals | `?meal=:id` | a meal |
| | `?add`, `?edit=:id`, `?copy=:id` | the form of a meal: empty, filled, or filled as a new one (`/me/meals` only) |
| | `?foods` | my foods (`/me/meals` only) |
| Days | `?day=:id` | a day |
| | `?meal=:id` | a meal of that day. Closing it goes back to the day |
| | `?add`, `?edit=:id`, `?copy=:id` | the form of a day (`/me/days` only) |
| | `?reorder` | the order of my days (`/me/days` only) |

The form of a food is a step of the form of a meal, or of my foods. It has no address: opening it must never lose the meal being typed.

## 3. Foundations

### Colours

`theme.css` is the one of `../theme.css` with three more tokens. They come from the capsules, and only say what brings the calories.

| Token | Light | Dark |
|---|---|---|
| `--carbs` | `#93dcc0` | `#1f6b51` |
| `--protein` | `#10a877` | `#34d399` |
| `--fat` | `#0b3b2e` | `#d7f7ea` |

### Text

| Role | Classes | On a phone |
|---|---|---|
| Energy at the top of a meal, of a day or of the home total | 26px, `leading-[1.2] font-bold tracking-[-0.02em]` | |
| Energy at the bottom of a form | `text-xl font-bold tracking-[-0.015em]` | |
| Name in the sheet of a meal or of a day | `text-2xl font-bold` | 22px |
| Section title on the home page | `text-xl font-strong` | |
| Title of a panel on the home page | `text-heading font-strong` | |
| Name of a meal or of a day on a card | `text-name font-strong` | |
| Energy on a card, amounts under « Glucides, Protéines, Fibres, Lipides » | `text-base font-strong` | |
| Foods of a meal, times and meals of a day on a card, numbers of a member | `text-sm leading-[1.45]` | |
| « Glucides, Protéines, Fibres, Lipides », source of the values | `text-hint` | |
| Hours under the rack | `text-xs font-normal` | |

Figures that line up use `tabular-nums`. The other sizes are in `html/mockup.css`, under « v0.2.0, Full Diet ».

### Icons

All from Lucide: `utensils` for a meal, `calendar-days` for a day, `pill` for a supplement, `apple` for my foods, `arrow-up-down` to reorder, `arrow-up` and `arrow-down` to move a day, `search`, and `copy` to duplicate.

### Phone

- The tabs have short names. « Mes aliments » and « Ranger mes journées » become wide buttons under them.
- The latest days scroll sideways, 306px each, and stop on a card.
- The sheets of a meal and of a day come from the bottom. Every form takes the whole screen.
- Tables only keep three columns: the name, the amount or the time, and the calories.
- In the forms, each line takes two rows.

### Languages

English times are longer (« 8:00 AM »): their column is 60px wide on a card and 70px on the home page, instead of 40px and 44px.

## 4. Shared pieces

### Split capsule

One capsule cut in three, in this order: carbs, protein, fat. Each part grows with the calories that it brings: 4 for a gram of carbs or of protein, 9 for a gram of fat. 10px high on a card, 14px in a sheet and on the home page, 2px between the parts, 3px wide at least. When nothing brings calories, it is empty (`bg-pill-empty`, or `bg-pill-empty-deep` on a `bg-muted` surface). It is hidden from screen readers: the figures beside it say the same thing.

### Figures

Carbs, protein, fibre and fat, always in this order. A small capsule of 5 × 11px in front of the name repeats the colour of the part. Fibre has only an outline: it is not in the capsule.

### Hours rack

Twenty-four capsules, from midnight to 11 PM. A capsule is full when a meal starts in that hour, and cut in as many equal parts as there are meals, 4 at most. They spread over the whole width.

| | Capsule | Between parts | On a phone |
|---|---|---|---|
| on a card | 10 × 28px | 2px | 9px wide in the list that scrolls sideways |
| on the home page, in the sheet and the form | 20 × 44px | 3px | 9.5 × 32px, 2px |

Under the large one, « 0 h », « 6 h », « 12 h » and « 18 h » start at the left edge of their capsule. In English: « 12 AM », « 6 AM », « 12 PM » and « 6 PM ». It is hidden from screen readers. An empty rack is the empty state of a day.

### Meal card

Same grid, padding and hover as a supplement card. The whole card is one link.

- The name and, on its right, the energy.
- The short names of its foods (section 6), on one line that ends with an ellipsis.
- The split capsule and the figures.
- After a line at the bottom, the pictures of its supplements (28px) and their names, on one line.

A meal without food says « Seulement des compléments », then lists each supplement with its picture (32px) and its amount. A meal that brings no calories has no energy, no capsule and no figures.

### Day card

- The name, the energy and « 5 repas, de 08:00 à 22:30 ».
- The hours rack.
- Its first 6 meals: time, name, energy without its unit. Then « et 2 autres ».
- At the bottom, the split capsule, the figures and the pictures of its supplements, each one once, 10 at most.

Among the latest days, the avatar (28px), the name of the member and the age come first: « **Nadia**, hier ».

### Meal sheet

`Dialog` of 880px at most on a computer, `Drawer` from the bottom on a phone.

- The name, then `description` with its line breaks.
- A `bg-muted` band: the energy, the weight of its foods (« 335 g d'aliments », where a milliliter counts as a gram), the split capsule and the figures. It is not there when nothing brings calories.
- A table of its foods, then one of its supplements. The second only has values for the supplements that have a nutrition, and no other column than the amount when none has.
- « Valeurs des aliments : table Ciqual 2025, Anses. » when a food comes from the catalogue. This line must stay: it names the source of the values.
- **For its owner:** delete, duplicate, edit. **For an admin,** on someone else's: delete. Nothing for the others.

### Day sheet

Same frame and same buttons. After the name and `description`, the band has « 5 repas » under the energy. Then come the large hours rack and one table: time, meal, energy and figures. Under the name of a meal come the short names of its foods, then its supplements with their amounts. The name opens the meal. The source of the values is only in the sheet of a meal.

### Meal form

`Dialog` of 720px at most, the whole screen on a phone. The title, the total and the buttons stay in view while the fields scroll.

| Field | Sent as | Rule |
|---|---|---|
| Name | `name` | required, 100 characters at most |
| Foods | `foods` | an amount in grams or in milliliters, more than 0, 3 decimals at most. Accept both the comma and the point |
| Supplements | `supplements` | an amount in the unit of the supplement, same rule |
| Notes | `description` | 2000 characters at most |

- **Search.** A `combobox` whose results open under the field and push the rest down. It starts at 2 letters and shows 5 foods at most, with their calories for 100 g and « Perso » on your own. Foods already in the meal are left out. The last line creates a food: « Créer un aliment », or « Créer « kéfir » » when nothing was found, and the name is then filled in: « Kéfir ».
- **Choosing a food** adds a line with 100 and empties the search. The line shows « 155 kcal pour 100 g », the amount, the calories of that amount and a cross.
- **Choosing a supplement** adds it with the amount of its dose. When it has a nutrition, « 113 kcal, 24 g de protéines » follows the amount. The button goes away when there is nothing left to add.
- **The total** follows what is typed. It is one of the few figures that the browser computes.
- A meal needs a food or a supplement. Its order is the one of the lines.
- Duplicating opens the form with « (copie) » after the name, and creates another meal.

### Food form

It takes the place of the form of the meal, whose content waits behind. « Retour au repas » changes nothing. « Ajouter au repas » creates the food at once, then adds it to the meal with 100. From my foods, the buttons are « Annuler » and « Enregistrer ».

| Field | Sent as | Rule |
|---|---|---|
| Name | `name` | required, 100 characters at most |
| For 100 g or 100 ml | `unit` | `gram` or `milliliter` |
| Calories | `energy_kcal` | required, from 0 to 900. Above, `errors.energy_too_high` appears while typing: the label probably gave kJ |
| Carbs, protein, fat | `carbs`, `protein`, `fat` | required, from 0 to 100 |
| Fibre | `fiber` | from 0 to 100, or empty: many labels do not give it |

### My foods

`Dialog` of 880px at most: a table of your own foods for 100 g or 100 ml, with a button to edit and one to delete each of them, then « Créer un aliment ». Correcting a value corrects every meal that uses it.

### Day form

Same frame as the form of a meal.

- The name, the large hours rack on a `bg-muted` panel, which follows what is typed, the meals, the notes, then the total.
- A line has a time (the native field of the browser), a meal chosen among yours, its energy and a cross.
- « Ajouter un repas » proposes 08:00, then 4 hours after the last line, 23:00 at most, and the first of your meals that is not in the day yet.
- The lines keep their place while you type. Once saved, the meals are always in the order of their times.
- The same meal can come back at another time, and two meals can share a time. The same meal twice at the same time is refused at once.

### Order of my days

`Dialog` of 480px at most: one line for each day, with buttons to move it up and down. « Enregistrer » sends the order. The first day is the one that opens on the home page.

### Supplements

- **Sheet:** two more lines between « Moment » and « Description ». « Valeurs », when there is a nutrition: « 113 kcal, 24 g de protéines, 1,5 g de glucides, 1,2 g de lipides par dose ». « Repas », when a meal uses it: their names.
- **Form:** after the dose, « Ajouter les valeurs nutritionnelles » opens five fields for one unit of the supplement (« Valeurs nutritionnelles pour 1 dose »), or for 100 g or 100 ml when it is counted in grams or in milliliters. Calories, carbs, protein and fat go together: all or none.
- **Unit:** locked by a purchase, by a meal, or by both. The reason changes: `form.unitLocked`, `form.unitLockedByMeals` or `form.unitLockedByBoth`.
- **Deleting it** says how many meals lose it: `supplement.deleteTextInMeals`, or `supplement.deleteText` when none uses it.

### Navigation bar

The profile menu has two more lines after « Ajouter un complément »: « Créer un repas » and « Créer une journée ».

### Confirmations and toasts

`AlertDialog` also asks before deleting a meal, a day or one of your foods, and names what loses it: « Ce repas est dans 3 journées : Journée ON, Journée OFF et Dimanche en famille. Il en sera retiré. » `Intl.ListFormat` writes the list. The title is always `supplement.deleteTitle`: « Supprimer Journée ON ? ».

New toasts: `meal.added` and `day.added`, with « Voir » which opens it, `meal.deleted`, `day.deleted` and `day.reordered`. An edit says `common.saved`, as before.

## 5. Pages

### Home

**My day**, for a member:

- The title, the date of the day, and « Créer »: a meal, a day or a supplement. It opens the form on your profile.
- The first of your days (section 4). A segmented control shows the others, and scrolls sideways when they are many. The next visit starts again with the first one.
- « Modifier » opens the form of the day that is shown. It is not there on a phone.
- The large hours rack, then the meals: time, name, foods, supplements with their amounts, energy. « Prochain » marks the first one from now on. A meal opens in `/me/meals?meal=:id`.
- On the right, or below on a phone: the total of that day, then « À racheter ».
- « À racheter » lists your supplements that are out of stock or run out within 7 days, the most urgent first, with the words and the colours of the stock line. Each one opens its stock tab.

**Latest days of the members:** the 3 latest ones of the others, from the newest. A card opens `/users/:userId/days?day=:id`.

**Members:** as before, under a section title. Under the name, the numbers of supplements, of meals and of days, each with its icon. Meals and days are only there from 1. Screen readers hear « 7 compléments » (`members.supplements`…). The hint under the title is gone.

**A visitor** starts with the latest days, whose title becomes the one of the page with `home.latestDaysHint` under it, then the members.

### Public profile and my profile

- The head keeps the cover, the avatar and the username. The number of supplements goes to its tab.
- Three tabs, each with its number, and none at 0: « Compléments alimentaires », « Repas » and « Journées alimentaires ». They are links to their addresses, in a `nav`. More tabs will come: nothing may assume that there are three.
- The first card of your own tabs, with a « + », opens the form. A day needs a meal first: without any, the tab shows the empty rack and « Crée d'abord un repas ».
- Meals go from the first created to the last, like supplements. Your days follow your order, on your public profile too.
- « Mes aliments » is on the right of the tabs, on « Repas ». « Ranger » is there on « Journées alimentaires », from 2 days.

### Log in and settings

Only texts change: `auth.tagline`, `settings.deleteAccountHint` and, when an admin deletes an account, `profile.deleteAccountText`.

## 6. Rules

### Nutrition

- **Food:** `value × quantity ÷ 100`.
- **Supplement** counted in grams or in milliliters: the same. In capsules, tablets, scoops, drops or sachets: `value × quantity`.
- **Meal:** the sum of its foods and of the supplements that have a nutrition. **Day:** the sum of its meals.
- **Round once,** at the end, to show a figure. Never add rounded figures.
- **Unknown fibre** counts for 0, and the total says so: « ≥ 17 g ».
- Totals come from the API. The browser only computes the lines of a table and the total of a form, with functions of `src/lib` that have their tests.

| | Quantity | Calories | Carbs | Protein | Fibre | Fat |
|---|---|---|---|---|---|---|
| Riz blanc, cuit, sans sel ajouté | 200 g | 310 | 66,4 g | 6,6 g | 2,8 g | 1,4 g |
| Poulet, filet sans peau grillé/poêlé, bio | 150 g | 216 | 0 g | 46,7 g | 0 g | 2,7 g |
| Haricot vert, cuit | 350 g | 103 | 10,5 g | 7 g | 14 g | 0,6 g |
| **Poulet, riz et haricots verts** | | **629 kcal** | **77 g** | **60 g** | **17 g** | **4,7 g** |

### Figures in words

| Where | Calories | Grams |
|---|---|---|
| Cards, bands, totals | « 2 067 kcal », no decimal | none from 10 up, one below: « 77 g », « 4,7 g » |
| Tables | « 310 », and « 62 kcal » in my foods | one at most: « 66,4 g », « 7 g » |
| Unknown fibre | | « – » in a table, « ≥ 17 g » in a total |

### Names of foods

- The catalogue has a French and an English name: show the one of the language. The names that members write are never translated.
- **Short name,** on the cards: what comes before the first comma or parenthesis. The names are joined by commas, and all but the first start with a small letter: « Riz blanc, poulet, haricot vert ».

### Times and ages

- A time is « 08:00 » in French and « 8:00 AM » in English. It belongs to no date and to no time zone.
- « Prochain » compares it with the clock of the browser. After the last meal, nothing is next.
- An age follows the rule of the notifications: « aujourd'hui », « hier », then « il y a 3 j » up to 13 days, then the short date. « hier » (`time.yesterday`) is new, for the notifications too.

### Finding a food

The API searches. Its rule, for its tests and for the texts:

- every word typed must start a word of the name, whatever the accents and the case. « œ » is read « oe »;
- a word of 5 letters or more that ends in « s » or « x » also finds its singular: « haricots » finds « Haricot vert, cuit »;
- your own foods come first, then the names that start with the first word, then the shortest ones.

`prototype.html` works this way, with 71 foods.

## 7. API

Proposals for [WDAWT/back](https://github.com/WDAWT/back), in the style of what exists. `demo.json` has examples of each shape.

| Shape | Fields |
|---|---|
| Nutrition | `energy_kcal`, `carbs`, `protein`, `fiber` (or `null`), `fat`. For 100 g or 100 ml of a food, and for one unit of a supplement as section 6 says |
| Food | `id`, `owner_id` (`null` in the catalogue), `name`, `name_en`, `unit`, `nutrition` |
| Meal | `id`, `owner_id`, `name`, `description`, `foods` (each with `quantity` and `food`), `supplements` (each with `quantity` and `supplement`: `id`, `name`, `image_url`, `dose_unit`, `nutrition`), `totals` |
| Diet day | `id`, `owner_id`, `name`, `description`, `created_at`, `meals` (each with `time` as `"08:00"` and `meal`), `totals` |
| Totals | the five values, not rounded, and `has_unknown_fiber` |
| Supplement | one more field: `nutrition`, or `null` |
| User in a list, public profile, my profile | three more fields: `supplements_count`, `meals_count` and `diet_days_count` |

| Action | Request | Then refresh |
|---|---|---|
| Home | `GET /users/me/diet-days`, `GET /users/me/supplements` and `GET /diet-days?limit=3&exclude_owner_id=:id`, where each day also has its `owner` | |
| Tabs of a profile | `GET /users/:id/meals` and `GET /users/:id/diet-days` | |
| My tabs | `GET /users/me/meals` and `GET /users/me/diet-days` | |
| Find a food | `GET /foods?search=…&limit=10`, logged in. Show the first 5 that are not in the meal | |
| My foods | `GET /users/me/foods`, `POST /foods`, `PATCH` or `DELETE` on `/foods/:id` | my foods, my meals, my days |
| Create, edit or delete a meal | `POST /meals`, `PATCH` or `DELETE` on `/meals/:id`. `foods` and `supplements` are sent whole, with `food_id` or `supplement_id` and `quantity` | my meals, my days, my profile |
| Create, edit or delete a day | `POST /diet-days`, `PATCH` or `DELETE` on `/diet-days/:id`. `meals` is sent whole, with `time` and `meal_id` | my days, my profile, the latest days |
| Reorder my days | `PUT /users/me/diet-days/order`, with all their identifiers | my days |
| Edit or delete a supplement | as before, with `nutrition` | also my meals and my days |

When the unit of a supplement changes, send its `nutrition` again: the values were for the former unit.

The names in the questions (« Ce repas est dans… ») come from the lists already on the page.

| Code | Where |
|---|---|
| `invalid_nutrition` | under the values of a food or of a supplement |
| `food_unit_in_use` | under the values of a food |
| `dose_unit_in_use` | under the unit, as before. A meal causes it too |
| `empty_meal`, `invalid_quantity` | under the supplements of the meal form. The second one shows `errors.invalid_amount` |
| `empty_day`, `repeated_meal` | under the meals of the day form |

The browser checks first, with more precise texts: `errors.nutrition_incomplete`, `errors.nutrition_all_or_none`, `errors.energy_too_high`, `errors.nutrient_out_of_range`, `errors.invalid_amount` and `errors.time_missing`.

## 8. States without a picture

- **Loading:** a `Skeleton` with the shape of what is coming, as before. While a search waits, the results of the previous one stay. Send it 200 ms after the last letter.
- **A part of the home page that fails:** its error and « Réessayer » in its place. The other parts stay. A search that fails says `errors.network` instead of its results, and still offers to create a food.
- **A single day:** no choice of days and no « Modifier » on the home page.
- **Meals but no day:** the button of `home-first-light` is « Créer une journée ».
- **Nothing to buy again:** « À racheter » is not there. Without a day either, the first panel takes the whole width.
- **No day from anyone:** the section is not there. For a visitor, `members.title` becomes the title of the page.
- **An empty tab on a public profile:** `profile.noSupplements`, `profile.noMeals` or `profile.noDays`.
- **No meal yet:** « Mes aliments » is there as soon as you have a food of your own or a meal. Without any food of your own, it says `food.listEmpty`.
- **A meal that lost everything it had:** its name and `meal.empty`. **A day that lost its meals:** `day.summary_zero` and empty racks.
- **An address to something deleted:** the tab opens alone, as before.
- **A food used by a meal:** « 100 g » and « 100 ml » are disabled, with `form.unitLockedByMeals`.
- **A wrong amount:** the field turns red, and `errors.invalid_amount` appears under the list.
- **An admin who deletes someone's day:** `day.deleteTextAdmin` instead of `day.deleteText`.
- **Leaving a form** in which something was typed asks for a confirmation, as before. It counts for the food too.

## 9. Order of work

One lot is one pull request, and the issues replace this section once they exist. Each lot needs the API that it calls. Reading comes before writing, because the tabs are behind every dialog.

| Lot | Content | Pictures |
|---|---|---|
| 1. Profiles | Colours, texts, rules of the nutrition, tabs and addresses, cards and sheets of meals and days, deletion by an admin. The buttons that open a form wait for lots 4 and 5 | `my-profile-*` but not `my-profile-english-*`, `public-profile-*`, `public-meals-*`, `public-days-*`, `my-meals-*`, `my-days-*`, `meal-mine-*`, `meal-public-*`, `day-mine-*`, `day-public-*`, `supplement-stock-*`, `supplement-added-toast-*` |
| 2. Home | My day, latest days, members, profile menu, texts of the login pages and of the settings | `home-*`, `profile-menu-*`, `notifications-*`, `my-profile-english-*`, `login-*`, `register-*`, `settings-*`, `account-delete-*` |
| 3. Supplements | Nutrition in the sheet and the form, locked unit, deletion | `supplement-mine-*`, `supplement-nutrition-*`, `supplement-public-*`, `supplement-add-*`, `supplement-edit-*`, `supplement-delete-*` |
| 4. Meals | Form, search, foods, duplicate, delete | `meal-search-*`, `meal-errors-*`, `meal-edit-*`, `meal-delete-*`, `meal-added-toast-*`, `food-*`, `foods-*` |
| 5. Days | Form, duplicate, delete, reorder | `day-errors-*`, `day-edit-*`, `day-delete-*`, `days-reorder-*` |

The names also stand for their `mobile-` versions. Each lot moves its files as [`README.md`](README.md) says, so that `npm run screens` always compares the site with what it should be. When a lot changes a screen whose new picture also needs a later lot, take that screen out of `screens/screens.spec.ts`, say so in the pull request, and bring it back with the later lot.

**Not in this version:** a dated log of what was really eaten, calorie goals, a day planned for each weekday, copying the meal of someone else, a photo of a meal, portions such as « 2 œufs », barcodes and brands, charts, and forgotten passwords.

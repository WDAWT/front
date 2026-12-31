# Specification

What each screen does, what it asks the API and how it behaves. The sizes that are not here are in `html/mockup.css`. The look mixes two directions of the first mockups: the compact layout of B and the emerald colours of C.

It describes v0.9.0: v0.1, then v0.2.0, Full Diet, with the meals, the diet days, the tabs of a profile and the home page, then v0.3.0, with the ideas and the bugs of the members, the forgotten password and the confirmation of an e-mail address, then v0.4.0, with the health entries, then v0.5.0, with the workouts and the kinds of days, then v0.6.0, with the restock e-mails and the calendar, then v0.7.0, with the exercises, the validated workouts, the charts and the way back, whose screens the maintainer approved on December 28, 2026, then v0.7.2, with the foods that are counted in pieces, then v0.8.0, with the weekdays of a supplement, the weight and the charts of the health entries, then v0.9.0, with an image for each supplement. It was written for the API at commit [`439be03`](https://github.com/WDAWT/back/commit/439be03) of `develop`. When the API has changed since, the API is right: say so to the maintainer before building the screen.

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

Each name is a picture in `screens/` and a page in `html/`. They all show the site for Camille on December 24, 2026 at 14:30, with the data of `demo.json`. The language is French unless stated otherwise.

| Name | Address | State | Theme | Size |
|---|---|---|---|---|
| `login-light` | `/login` | Visitor | light | 1440 × 900 |
| `login-error-light` | `/login` | After a refused login (`wrong_credentials`) | light | 1440 × 900 |
| `login-dark` | `/login` | Visitor | dark | 1440 × 900 |
| `register-errors-light` | `/register` | After a refused registration (`username_taken`) and a password that is too short | light | 1440 × 900 |
| `register-dark` | `/register` | Visitor | dark | 1440 × 900 |
| `home-light` | `/` | Camille, who has four days. Whole page | light | 1440 × 2030 |
| `home-dark` | `/` | Whole page | dark | 1440 × 2030 |
| `home-first-light` | `/` | A member who has no day yet. Whole page | light | 1440 × 1540 |
| `home-visitor-light` | `/` | Visitor: no day of their own, no profile menu, no bell. Whole page | light | 1440 × 1108 |
| `home-create-light` | `/` | Click « Créer » | light | 1440 × 900 |
| `profile-menu-light` | `/` | Click the avatar | light | 1440 × 900 |
| `notifications-dark` | `/` | Click the bell | dark | 1440 × 900 |
| `public-profile-light` | `/users/:userId` | Théo's page, as Camille. Whole page | light | 1440 × 1000 |
| `public-profile-dark` | `/users/:userId` | Théo's page, as Camille. Whole page | dark | 1440 × 1000 |
| `public-profile-admin-light` | `/users/:userId` | Théo's page, as an admin: adds the button that deletes the account | light | 1440 × 900 |
| `public-meals-light` | `/users/:userId/meals` | Whole page | light | 1440 × 1090 |
| `public-meals-dark` | `/users/:userId/meals` | Whole page | dark | 1440 × 1090 |
| `public-days-light` | `/users/:userId/days` | Whole page | light | 1440 × 915 |
| `supplement-public-light` | `/users/:userId?supplement=:id` | Click a card of Théo's page | light | 1440 × 900 |
| `supplement-public-dark` | `/users/:userId?supplement=:id` | Click a card of Théo's page | dark | 1440 × 900 |
| `meal-public-light` | `/users/:userId/meals?meal=:id` | Click a meal of Théo | light | 1440 × 900 |
| `day-public-light` | `/users/:userId/days?day=:id` | Click a day of Théo | light | 1440 × 1180 |
| `my-profile-light` | `/me` | Camille's own page. Whole page | light | 1440 × 1030 |
| `my-profile-dark` | `/me` | Camille's own page. Whole page | dark | 1440 × 1030 |
| `my-profile-english-light` | `/me` | In English, with the profile menu open | light | 1440 × 900 |
| `my-profile-empty-light` | `/me` | New account: no picture, no cover, no supplement, reminders off, bell open | light | 1440 × 900 |
| `my-meals-light` | `/me/meals` | Whole page | light | 1440 × 1123 |
| `my-meals-empty-light` | `/me/meals` | New account, without a meal | light | 1440 × 700 |
| `my-days-light` | `/me/days` | Whole page | light | 1440 × 1240 |
| `my-days-dark` | `/me/days` | Whole page | dark | 1440 × 1240 |
| `my-days-english-light` | `/me/days` | In English. Whole page | light | 1440 × 1240 |
| `my-days-empty-light` | `/me/days` | New account, without a meal or a workout: a day needs one of them first | light | 1440 × 760 |
| `supplement-mine-light` | `/me?supplement=:id` | Click one of your cards | light | 1440 × 900 |
| `supplement-nutrition-light` | `/me?supplement=:id` | A supplement with a nutrition, used in a meal | light | 1440 × 900 |
| `supplement-stock-light` | `/me?supplement=:id&tab=stock` | Second tab | light | 1440 × 900 |
| `supplement-stock-low-dark` | `/me?supplement=:id&tab=stock` | A supplement that runs out within 7 days | dark | 1440 × 900 |
| `supplement-stock-first-light` | `/me?supplement=:id&tab=stock` | No purchase yet, and a supplement without a picture | light | 1440 × 900 |
| `supplement-add-light` | `/me?add` | The « + » card, « Créer » or the profile menu. Shown while typing | light | 1440 × 1080 |
| `supplement-images-light` | `/me?add` | Click « Images » in the form, without any choice yet | light | 1440 × 900 |
| `supplement-images-search-light` | `/me?add` | The same step, while looking for « prot » | light | 1440 × 900 |
| `supplement-images-none-light` | `/me?add` | The same step, when nothing has this name | light | 1440 × 900 |
| `supplement-edit-dark` | `/me?edit=:id` | « Modifier » in the sheet. The unit is locked: it has purchases, and a meal uses it | dark | 1440 × 1140 |
| `supplement-edit-nutrition-light` | `/me?edit=:id` | The same form, for a supplement with a nutrition | light | 1440 × 1200 |
| `supplement-delete-light` | `/me` | « Supprimer » in the sheet. A meal uses it | light | 1440 × 900 |
| `supplement-added-toast-light` | `/me` | Just after adding a supplement | light | 1440 × 900 |
| `meal-mine-dark` | `/me/meals?meal=:id` | Click one of your meals | dark | 1440 × 900 |
| `meal-search-light` | `/me/meals?add` | « Créer un repas », while looking for a food | light | 1440 × 900 |
| `meal-errors-light` | `/me/meals?add` | After « Créer le repas » on an empty form | light | 1440 × 900 |
| `meal-edit-light` | `/me/meals?edit=:id` | « Modifier » in the meal | light | 1440 × 1040 |
| `meal-pieces-light` | `/me/meals?meal=:id` | A meal with foods that are counted: their pieces, then their weight | light | 1440 × 900 |
| `meal-edit-pieces-light` | `/me/meals?edit=:id` | « Modifier » in this meal: 2 eggs, and half an avocado | light | 1440 × 1040 |
| `meal-delete-light` | `/me/meals` | « Supprimer » in a meal that days use | light | 1440 × 900 |
| `meal-added-toast-light` | `/me/meals` | Just after duplicating a meal | light | 1440 × 900 |
| `food-add-light` | `/me/meals?add` | « Créer » under a search that found nothing. Shown while typing | light | 1440 × 900 |
| `foods-light` | `/me/meals?foods` | « Mes aliments » | light | 1440 × 900 |
| `food-delete-light` | `/me/meals?foods` | The bin of a food that a meal uses | light | 1440 × 900 |
| `day-mine-dark` | `/me/days?day=:id` | Click one of your days | dark | 1440 × 1180 |
| `day-errors-light` | `/me/days?add` | After « Créer la journée » on an empty form | light | 1440 × 900 |
| `day-edit-light` | `/me/days?edit=:id` | « Modifier » in the day, or on the home page | light | 1440 × 1300 |
| `day-delete-light` | `/me/days` | « Supprimer » in the day | light | 1440 × 900 |
| `days-reorder-light` | `/me/days?reorder` | « Ranger » | light | 1440 × 900 |
| `settings-light` | `/settings` | Whole page | light | 1440 × 2350 |
| `settings-dark` | `/settings` | Whole page | dark | 1440 × 2350 |
| `account-delete-light` | `/settings` | Last button of the page | light | 1440 × 900 |
| `forgotten-password-light` | `/forgotten-password` | « Mot de passe oublié ? » on the login page | light | 1440 × 900 |
| `forgotten-password-dark` | `/forgotten-password` | The same | dark | 1440 × 900 |
| `forgotten-password-english-light` | `/forgotten-password` | In English | light | 1440 × 900 |
| `forgotten-password-limit-light` | `/forgotten-password` | After a refused request (`email_quota_reached`) | light | 1440 × 900 |
| `forgotten-password-sent-light` | `/forgotten-password` | After « Envoyer le lien », with or without an account | light | 1440 × 900 |
| `reset-password-light` | `/reset-password#token=…` | The link of the e-mail | light | 1440 × 900 |
| `reset-password-expired-light` | `/reset-password#token=…` | After « Changer le mot de passe » with a link that no longer works (`invalid_link`) | light | 1440 × 900 |
| `login-password-changed-light` | `/login` | Just after choosing the new password | light | 1440 × 900 |
| `confirm-email-light` | `/confirm-email#token=…` | The link of the e-mail | light | 1440 × 900 |
| `confirm-email-done-light` | `/confirm-email#token=…` | After « Confirmer mon adresse » | light | 1440 × 900 |
| `confirm-email-expired-light` | `/confirm-email#token=…` | The same, with a link that no longer works (`invalid_link`) | light | 1440 × 900 |
| `home-unconfirmed-light` | `/` | A member whose address is not confirmed yet | light | 1440 × 900 |
| `settings-unconfirmed-light` | `/settings` | The same member. Whole page | light | 1440 × 2443 |
| `email-fix-light` | `/settings?fix-email` | « Corriger l'adresse » | light | 1440 × 900 |
| `feedback-light` | `/feedback` | The ideas, the most voted first. Whole page | light | 1440 × 1533 |
| `feedback-dark` | `/feedback` | Whole page | dark | 1440 × 1533 |
| `feedback-english-light` | `/feedback` | In English. Whole page | light | 1440 × 1533 |
| `feedback-bugs-light` | `/feedback/bugs` | Whole page | light | 1440 × 1026 |
| `feedback-mine-light` | `/feedback` | « À moi » | light | 1440 × 700 |
| `feedback-empty-light` | `/feedback` | Nobody has written anything yet | light | 1440 × 700 |
| `post-voted-light` | `/feedback?post=:id` | The idea of someone else, with my vote | light | 1440 × 900 |
| `post-mine-light` | `/feedback?post=:id` | My idea, still pending: I can edit it and delete it | light | 1440 × 900 |
| `post-frozen-light` | `/feedback/bugs?post=:id` | My bug, in progress: it no longer changes | light | 1440 × 900 |
| `post-declined-light` | `/feedback?post=:id` | My declined idea: I can only delete it | light | 1440 × 900 |
| `post-done-dark` | `/feedback?post=:id` | An idea that is done: the votes are closed | dark | 1440 × 900 |
| `post-add-light` | `/feedback?add` | « Proposer une idée » | light | 1440 × 900 |
| `post-errors-light` | `/feedback/bugs?add` | « Signaler un bug », then « Envoyer » on an empty form | light | 1440 × 900 |
| `post-edit-light` | `/feedback?edit=:id` | « Modifier » in my idea | light | 1440 × 900 |
| `post-locked-light` | `/feedback?edit=:id` | After « Enregistrer », when an admin has just taken it (`feedback_locked`) | light | 1440 × 900 |
| `post-delete-light` | `/feedback?post=:id` | « Supprimer » in my idea | light | 1440 × 900 |
| `post-admin-light` | `/feedback?post=:id` | The same sheet, for an admin | light | 1440 × 900 |
| `post-decline-light` | `/feedback?post=:id` | An admin, after « Abandonné ». Shown while typing | light | 1440 × 900 |
| `post-decline-dark` | `/feedback?post=:id` | The same | dark | 1440 × 900 |
| `post-decline-english-light` | `/feedback?post=:id` | The same, in English | light | 1440 × 900 |
| `home-health-light` | `/` | My entry of the day is filled in | light | 1440 × 1010 |
| `home-health-dark` | `/` | The same | dark | 1440 × 1010 |
| `home-health-weekly-light` | `/` | A member who fills in an entry a week, and has not yet | light | 1440 × 1010 |
| `my-health-light` | `/me/health` | Camille fills in an entry a day, and shares them. Whole page | light | 1440 × 2028 |
| `my-health-english-light` | `/me/health` | In English | light | 1440 × 900 |
| `my-health-private-light` | `/me/health` | The sharing is off | light | 1440 × 900 |
| `my-health-empty-light` | `/me/health` | No entry yet. Whole page | light | 1440 × 700 |
| `health-mine-light` | `/me/health?entry=:id` | Click one of my entries | light | 1440 × 900 |
| `health-mine-dark` | `/me/health?entry=:id` | An entry without all its answers | dark | 1440 × 900 |
| `health-delete-light` | `/me/health?entry=:id` | « Supprimer » in my entry | light | 1440 × 900 |
| `health-add-light` | `/me/health?add` | « Remplir la fiche d'aujourd'hui » | light | 1440 × 1200 |
| `health-errors-light` | `/me/health?add` | « Enregistrer » on an empty form | light | 1440 × 1200 |
| `health-add-week-light` | `/me/health?add` | The same form, for a member who fills in an entry a week | light | 1440 × 1200 |
| `health-edit-light` | `/me/health?edit=:id` | « Modifier » in my entry | light | 1440 × 1300 |
| `health-edit-dark` | `/me/health?edit=:id` | The same | dark | 1440 × 1300 |
| `health-edit-english-light` | `/me/health?edit=:id` | The same, in English | light | 1440 × 1300 |
| `public-health-light` | `/users/:userId/health` | Théo fills in an entry a week, and shares them. Whole page | light | 1440 × 1074 |
| `public-health-private-light` | `/users/:userId/health` | Sarah does not share hers (`health_private`). Whole page | light | 1440 × 720 |
| `public-health-visitor-light` | `/users/:userId/health` | Visitor, on Théo's page. Whole page | light | 1440 × 781 |
| `health-public-light` | `/users/:userId/health?entry=:id` | Click an entry of Théo | light | 1440 × 900 |
| `settings-health-private-light` | `/settings` | An entry a week, and the sharing is off. Whole page | light | 1440 × 2350 |
| `health-share-light` | `/settings` | The switch of the sharing, to turn it on again | light | 1440 × 900 |
| `health-stats-light` | `/me/health/stats` | « Mes statistiques » on « Santé »: four charts on the screen | light | 1440 × 900 |
| `health-stats-dark` | `/me/health/stats` | Two scales over the same weeks, with the pointer over a week | dark | 1440 × 900 |
| `health-stats-two-light` | `/me/health/stats` | Two charts. The first one has three scales, with the pointer over a week, and the second one is a trend | light | 1440 × 900 |
| `health-stats-english-light` | `/me/health/stats` | In English, with the pointer over an entry of a week | light | 1440 × 900 |
| `health-stats-empty-light` | `/me/health/stats` | No health entry yet | light | 1440 × 900 |
| `health-stats-no-chart-light` | `/me/health/stats` | Entries, but no chart yet | light | 1440 × 900 |
| `health-chart-table-light` | `/me/health/stats` | « Voir les chiffres » in the menu of a chart | light | 1440 × 900 |
| `health-chart-add-light` | `/me/health/stats?add` | « Ajouter un graphique »: the templates | light | 1440 × 900 |
| `health-chart-form-light` | `/me/health/stats?add` | The third template: a weight and a duration | light | 1440 × 1000 |
| `health-chart-form-scores-light` | `/me/health/stats?add` | The fifth one: all the scores | light | 1440 × 1100 |
| `health-chart-form-options-light` | `/me/health/stats?chart=:id` | « Configurer », then « Plus d'options » | light | 1440 × 1300 |
| `home-training-light` | `/` | The day that is chosen only holds a workout. Whole page | light | 1440 × 1739 |
| `my-workouts-light` | `/me/workouts` | Whole page | light | 1440 × 992 |
| `my-workouts-dark` | `/me/workouts` | Whole page | dark | 1440 × 992 |
| `my-workouts-english-light` | `/me/workouts` | In English. Whole page | light | 1440 × 992 |
| `my-workouts-empty-light` | `/me/workouts` | New account, without a workout. Whole page | light | 1440 × 640 |
| `public-workouts-light` | `/users/:userId/workouts` | Whole page | light | 1440 × 900 |
| `workout-mine-light` | `/me/workouts?workout=:id` | Click one of your workouts | light | 1440 × 1400 |
| `workout-mine-dark` | `/me/workouts?workout=:id` | A circuit | dark | 1440 × 900 |
| `workout-public-light` | `/users/:userId/workouts?workout=:id` | Click a workout of Théo | light | 1440 × 1300 |
| `workout-delete-light` | `/me/workouts` | « Supprimer » in a workout that a day uses | light | 1440 × 900 |
| `workout-add-light` | `/me/workouts?add` | « Créer une séance » | light | 1440 × 900 |
| `workout-errors-light` | `/me/workouts?add` | After « Créer la séance » on an empty form | light | 1440 × 900 |
| `workout-methods-light` | `/me/workouts?add` | « Ajouter une tâche »: the method first | light | 1440 × 900 |
| `workout-edit-light` | `/me/workouts?edit=:id` | « Modifier » in the workout | light | 1440 × 1000 |
| `workout-edit-dark` | `/me/workouts?edit=:id` | The same | dark | 1440 × 1000 |
| `workout-edit-english-light` | `/me/workouts?edit=:id` | The same, in English | light | 1440 × 1000 |
| `task-classic-light` | `/me/workouts?edit=:id` | A task of the workout | light | 1440 × 1000 |
| `task-top-set-light` | `/me/workouts?edit=:id` | A task of the workout | light | 1440 × 1000 |
| `task-top-set-english-light` | `/me/workouts?edit=:id` | The same, in English | light | 1440 × 1000 |
| `task-drop-set-light` | `/me/workouts?edit=:id` | A task of the workout | light | 1440 × 1000 |
| `task-bi-set-light` | `/me/workouts?edit=:id` | A task of the workout | light | 1440 × 1000 |
| `task-superset-light` | `/me/workouts?edit=:id` | A task of the workout | light | 1440 × 1000 |
| `task-circuit-light` | `/me/workouts?edit=:id` | A task of the workout | light | 1440 × 1000 |
| `task-circuit-dark` | `/me/workouts?edit=:id` | The same | dark | 1440 × 1000 |
| `task-heavier-light` | `/me/workouts?edit=:id` | « Changer », then « Drop set », in a task whose weight never goes down | light | 1440 × 1000 |
| `task-errors-light` | `/me/workouts?add` | « Ajouter à la séance » on an empty bi-set | light | 1440 × 900 |
| `day-mine-light` | `/me/days?day=:id` | A day with meals and a workout | light | 1440 × 1180 |
| `day-training-light` | `/me/days?day=:id` | A day that only holds a workout | light | 1440 × 1200 |
| `day-workout-gone-light` | `/me/days?day=:id` | The workout of the day was deleted | light | 1440 × 1180 |
| `day-add-light` | `/me/days?add` | « Créer une journée » | light | 1440 × 900 |
| `day-edit-dark` | `/me/days?edit=:id` | « Modifier » in a day with meals and a workout | dark | 1440 × 1300 |
| `day-edit-off-light` | `/me/days?edit=:id` | « Modifier » in a day with meals only | light | 1440 × 1100 |
| `day-edit-training-light` | `/me/days?edit=:id` | « Modifier » in a day that only holds a workout | light | 1440 × 900 |
| `day-edit-kind-light` | `/me/days?edit=:id` | The same form as `day-edit-light`, after « Entraînement » | light | 1440 × 1000 |
| `settings-restock-light` | `/settings` | The e-mails are on, and three supplements wait for the first one. Whole page | light | 1440 × 2578 |
| `settings-restock-dark` | `/settings` | The same | dark | 1440 × 2578 |
| `settings-restock-english-light` | `/settings` | The same, in English | light | 1440 × 2579 |
| `settings-restock-other-light` | `/settings` | A threshold of 45 days. Whole page | light | 1440 × 2693 |
| `settings-restock-error-light` | `/settings` | « Enregistrer » after typing 5. Whole page | light | 1440 × 2634 |
| `settings-restock-connected-light` | `/settings` | A calendar reads the address. Whole page | light | 1440 × 2524 |
| `settings-restock-file-light` | `/settings` | Only the file was downloaded. Whole page | light | 1440 × 2540 |
| `calendar-address-light` | `/settings` | « Changer l'adresse secrète » | light | 1440 × 900 |
| `calendar-light` | `/calendar#token=…` | What the button of the e-mail opens | light | 1440 × 900 |
| `calendar-dark` | `/calendar#token=…` | The same | dark | 1440 × 900 |
| `calendar-english-light` | `/calendar#token=…` | The same, in English | light | 1440 × 900 |
| `calendar-apple-light` | `/calendar#token=…` | After « Apple Calendrier » | light | 1440 × 900 |
| `calendar-outlook-light` | `/calendar#token=…` | After « Outlook » | light | 1440 × 900 |
| `calendar-more-light` | `/calendar#token=…` | « Ça ne marche pas ? » | light | 1440 × 1000 |
| `calendar-connected-light` | `/calendar#token=…` | A calendar already reads the address | light | 1440 × 900 |
| `calendar-outdated-light` | `/calendar#token=…` | The file was downloaded, then the day changed | light | 1440 × 900 |
| `calendar-empty-light` | `/calendar#token=…` | No reminder yet | light | 1440 × 900 |
| `calendar-gone-light` | `/calendar#token=…` | The address has changed | light | 1440 × 900 |
| `progress-light` | `/me/progress` | Four charts on the screen: each number is one that the page remembers | light | 1440 × 900 |
| `progress-two-light` | `/me/progress` | Two charts | light | 1440 × 900 |
| `progress-one-light` | `/me/progress` | One chart, with the pointer over a day | light | 1440 × 900 |
| `progress-six-light` | `/me/progress` | Six charts | light | 1440 × 900 |
| `progress-dark` | `/me/progress` | Four charts, with the pointer over a week | dark | 1440 × 900 |
| `progress-english-light` | `/me/progress` | In English, with the pointer over a day | light | 1440 × 900 |
| `progress-six-months-light` | `/me/progress` | « 6 mois »: the period of all the charts that have none of their own | light | 1440 × 900 |
| `chart-menu-light` | `/me/progress` | « Plus » on the first chart | light | 1440 × 900 |
| `chart-table-light` | `/me/progress` | « Voir les chiffres » in this menu | light | 1440 × 900 |
| `chart-week-light` | `/me/progress` | The volume of the week, with the pointer over a muscle | light | 1440 × 900 |
| `chart-last-week-light` | `/me/progress` | « Semaine précédente » on the volume of the week | light | 1440 × 900 |
| `charts-reorder-light` | `/me/progress?reorder` | « Ranger » | light | 1440 × 900 |
| `chart-delete-light` | `/me/progress` | « Supprimer » in the menu of a chart | light | 1440 × 900 |
| `progress-empty-light` | `/me/progress` | No validated workout yet | light | 1440 × 900 |
| `progress-no-chart-light` | `/me/progress` | Every chart is deleted | light | 1440 × 900 |
| `progress-no-muscle-light` | `/me/progress` | Just after the update: no exercise has a muscle yet | light | 1440 × 900 |
| `chart-add-light` | `/me/progress?add` | « Ajouter un graphique »: the templates | light | 1440 × 900 |
| `chart-form-methods-light` | `/me/progress?add` | The first template | light | 1440 × 1000 |
| `chart-form-compare-light` | `/me/progress?add` | The second one | light | 1440 × 1000 |
| `chart-form-two-light` | `/me/progress?add` | The third one | light | 1440 × 1000 |
| `chart-form-week-light` | `/me/progress?add` | The fourth one | light | 1440 × 1000 |
| `chart-form-errors-light` | `/me/progress?add` | The last one, then « Ajouter le graphique » | light | 1440 × 1000 |
| `chart-form-options-light` | `/me/progress?chart=:id` | « Configurer », then « Plus d'options » | light | 1440 × 1420 |
| `chart-form-dark` | `/me/progress?chart=:id` | « Configurer » | dark | 1440 × 1000 |
| `home-workout-done-light` | `/` | The workout of the day on screen was validated today | light | 1440 × 1000 |
| `workout-validate-light` | `/me/workouts?validate=:id` | « Valider la séance » in the sheet of a workout | light | 1440 × 1820 |
| `workout-validate-errors-light` | `/me/workouts?validate=:id` | A range instead of a number, then « Valider la séance » | light | 1440 × 1000 |
| `history-light` | `/me/progress/history` | Whole page | light | 1440 × 1354 |
| `log-light` | `/me/progress/history?log=:id` | Click a workout of the history | light | 1440 × 1500 |
| `log-edit-light` | `/me/progress/history?edit=:id` | « Modifier » in this sheet | light | 1440 × 1800 |
| `log-delete-light` | `/me/progress/history?log=:id` | « Supprimer » in this sheet | light | 1440 × 900 |
| `log-from-workout-light` | `/me/workouts?workout=:id&log=:id` | « Voir » in the sheet of a workout: the arrow comes back to it | light | 1440 × 1300 |
| `exercises-light` | `/me/workouts?exercises` | « Mes exercices » | light | 1440 × 1300 |
| `exercises-no-muscle-light` | `/me/progress?exercises` | « Choisir les muscles », when no exercise has one | light | 1440 × 1300 |
| `exercise-add-light` | `/me/workouts?exercises` | « Créer un exercice » | light | 1440 × 900 |
| `exercise-merge-light` | `/me/workouts?exercises` | The pencil of an exercise, then the name of another one | light | 1440 × 900 |
| `exercise-used-light` | `/me/workouts?exercises` | The bin of an exercise that a workout uses | light | 1440 × 900 |
| `task-suggestions-light` | `/me/workouts?add` | « Classique », while typing the name of an exercise | light | 1440 × 900 |
| `task-range-light` | `/me/workouts?edit=:id` | A task with a range of repetitions | light | 1440 × 1000 |
| `back-progress-light` | `/me/progress` | « Ma progression » on the home page: the arrow says where one comes from | light | 1440 × 900 |
| `back-login-light` | `/login` | « Se connecter » on the page of Théo | light | 1440 × 900 |
| `back-calendar-light` | `/calendar#token=…` | « Ajouter à mon calendrier » in the settings | light | 1440 × 900 |
| `back-meal-light` | `/me/days?day=:id&meal=:id` | A meal opened from a day: the arrow comes back to it | light | 1440 × 960 |
| `mobile-login-light` | `/login` | Visitor | light | 390 × 844 |
| `mobile-home-light` | `/` | Whole page | light | 390 × 3892 |
| `mobile-home-dark` | `/` | Logged in | dark | 390 × 844 |
| `mobile-profile-menu-light` | `/` | Tap the avatar | light | 390 × 844 |
| `mobile-notifications-light` | `/` | Tap the bell | light | 390 × 844 |
| `mobile-public-profile-light` | `/users/:userId` | Théo's page | light | 390 × 844 |
| `mobile-public-days-light` | `/users/:userId/days` | Whole page | light | 390 × 1223 |
| `mobile-supplement-public-dark` | `/users/:userId?supplement=:id` | Tap a card: the sheet comes from the bottom | dark | 390 × 844 |
| `mobile-meal-public-light` | `/users/:userId/meals?meal=:id` | Tap a meal: the sheet comes from the bottom | light | 390 × 844 |
| `mobile-my-profile-light` | `/me` | Whole page | light | 390 × 1882 |
| `mobile-my-profile-dark` | `/me` | Whole page | dark | 390 × 1882 |
| `mobile-my-meals-light` | `/me/meals` | Whole page | light | 390 × 2205 |
| `mobile-my-days-dark` | `/me/days` | Whole page | dark | 390 × 2148 |
| `mobile-supplement-stock-low-light` | `/me?supplement=:id&tab=stock` | A supplement that runs out within 7 days | light | 390 × 844 |
| `mobile-supplement-add-dark` | `/me?add` | The form takes the whole screen | dark | 390 × 844 |
| `mobile-supplement-images-dark` | `/me?add` | Click « Images » once « Créatine » was chosen | dark | 390 × 844 |
| `mobile-meal-search-dark` | `/me/meals?add` | The form takes the whole screen, while looking for a food | dark | 390 × 844 |
| `mobile-meal-edit-light` | `/me/meals?edit=:id` | The whole form | light | 390 × 1230 |
| `mobile-meal-pieces-light` | `/me/meals?meal=:id` | The meal with foods that are counted | light | 390 × 844 |
| `mobile-meal-edit-pieces-light` | `/me/meals?edit=:id` | The same form, whole | light | 390 × 1230 |
| `mobile-food-add-light` | `/me/meals?add` | « Créer » under a search that found nothing. Shown while typing | light | 390 × 844 |
| `mobile-day-mine-dark` | `/me/days?day=:id` | Tap one of your days: the sheet comes from the bottom | dark | 390 × 844 |
| `mobile-day-edit-light` | `/me/days?edit=:id` | The whole form | light | 390 × 1560 |
| `mobile-settings-light` | `/settings` | Whole page | light | 390 × 3003 |
| `mobile-forgotten-password-light` | `/forgotten-password` | « Mot de passe oublié ? » on the login page | light | 390 × 844 |
| `mobile-forgotten-password-sent-light` | `/forgotten-password` | After « Envoyer le lien » | light | 390 × 844 |
| `mobile-reset-password-dark` | `/reset-password#token=…` | The link of the e-mail | dark | 390 × 844 |
| `mobile-home-unconfirmed-light` | `/` | A member whose address is not confirmed yet | light | 390 × 844 |
| `mobile-email-fix-light` | `/settings?fix-email` | « Corriger l'adresse » | light | 390 × 844 |
| `mobile-feedback-light` | `/feedback` | Whole page | light | 390 × 2055 |
| `mobile-feedback-bugs-dark` | `/feedback/bugs` | The bugs | dark | 390 × 844 |
| `mobile-post-mine-light` | `/feedback?post=:id` | Tap one of my ideas: the sheet comes from the bottom | light | 390 × 844 |
| `mobile-post-add-light` | `/feedback?add` | The form takes the whole screen | light | 390 × 844 |
| `mobile-post-locked-light` | `/feedback?edit=:id` | After « Enregistrer », when an admin has just taken it | light | 390 × 844 |
| `mobile-post-decline-light` | `/feedback?post=:id` | An admin, after « Abandonné » | light | 390 × 844 |
| `mobile-home-health-light` | `/` | My entry of the day is filled in. Whole page | light | 390 × 4006 |
| `mobile-my-health-light` | `/me/health` | The first of my entries | light | 390 × 1600 |
| `mobile-health-add-light` | `/me/health?add` | The form takes the whole screen | light | 390 × 1200 |
| `mobile-health-add-week-light` | `/me/health?add` | The same, for a member who fills in an entry a week | light | 390 × 1200 |
| `mobile-health-edit-dark` | `/me/health?edit=:id` | « Modifier » in my entry | dark | 390 × 1400 |
| `mobile-health-public-light` | `/users/:userId/health?entry=:id` | Tap an entry of Théo: the sheet comes from the bottom | light | 390 × 844 |
| `mobile-public-health-private-light` | `/users/:userId/health` | Sarah does not share hers | light | 390 × 844 |
| `mobile-health-share-light` | `/settings` | The switch of the sharing, to turn it on again | light | 390 × 844 |
| `mobile-health-stats-light` | `/me/health/stats` | Two charts on the screen, among 1, 2 and 3. Whole page | light | 390 × 2327 |
| `mobile-health-stats-dark` | `/me/health/stats` | The same, after touching a day | dark | 390 × 844 |
| `mobile-health-chart-form-light` | `/me/health/stats?add` | The third template: the chart is at the top | light | 390 × 1400 |
| `mobile-home-training-dark` | `/` | The day that is chosen only holds a workout | dark | 390 × 1500 |
| `mobile-my-workouts-light` | `/me/workouts` | Whole page | light | 390 × 1680 |
| `mobile-workout-mine-dark` | `/me/workouts?workout=:id` | Tap one of your workouts: the sheet comes from the bottom | dark | 390 × 2100 |
| `mobile-workout-methods-light` | `/me/workouts?add` | « Ajouter une tâche »: the method first | light | 390 × 844 |
| `mobile-workout-edit-light` | `/me/workouts?edit=:id` | The whole form | light | 390 × 1200 |
| `mobile-task-top-set-light` | `/me/workouts?edit=:id` | The whole form of a task | light | 390 × 960 |
| `mobile-task-circuit-light` | `/me/workouts?edit=:id` | The whole form of a task | light | 390 × 1100 |
| `mobile-day-training-light` | `/me/days?day=:id` | A day that only holds a workout | light | 390 × 1300 |
| `mobile-settings-restock-light` | `/settings` | The e-mails are on. Whole page | light | 390 × 3393 |
| `mobile-settings-restock-connected-light` | `/settings` | A calendar reads the address. Whole page | light | 390 × 3334 |
| `mobile-calendar-light` | `/calendar#token=…` | What the button of the e-mail opens | light | 390 × 844 |
| `mobile-calendar-apple-light` | `/calendar#token=…` | After « Apple Calendrier » | light | 390 × 844 |
| `mobile-calendar-more-light` | `/calendar#token=…` | « Ça ne marche pas ? » | light | 390 × 1044 |
| `mobile-calendar-outdated-dark` | `/calendar#token=…` | The file was downloaded, then the day changed | dark | 390 × 844 |
| `mobile-progress-light` | `/me/progress` | Two charts on the screen, among 1, 2 and 3. Whole page | light | 390 × 2144 |
| `mobile-progress-one-light` | `/me/progress` | One chart | light | 390 × 844 |
| `mobile-progress-three-light` | `/me/progress` | Three charts | light | 390 × 844 |
| `mobile-progress-dark` | `/me/progress` | Two charts, after touching a day | dark | 390 × 844 |
| `mobile-chart-menu-light` | `/me/progress` | « Plus » on the first chart | light | 390 × 844 |
| `mobile-chart-add-light` | `/me/progress?add` | The templates | light | 390 × 844 |
| `mobile-chart-form-light` | `/me/progress?add` | The first template: the chart is at the top | light | 390 × 1500 |
| `mobile-chart-form-options-light` | `/me/progress?chart=:id` | « Configurer », then « Plus d'options » | light | 390 × 2300 |
| `mobile-progress-empty-light` | `/me/progress` | No validated workout yet | light | 390 × 844 |
| `mobile-history-light` | `/me/progress/history` | Whole page | light | 390 × 1676 |
| `mobile-log-light` | `/me/progress/history?log=:id` | Tap a workout of the history | light | 390 × 1500 |
| `mobile-workout-validate-light` | `/me/workouts?validate=:id` | « Valider la séance » in the sheet of a workout | light | 390 × 1500 |
| `mobile-exercises-light` | `/me/workouts?exercises` | « Exercices » above the workouts | light | 390 × 844 |
| `mobile-task-suggestions-light` | `/me/workouts?add` | « Bi-set », while typing the name of an exercise | light | 390 × 844 |
| `mobile-back-meal-light` | `/me/days?day=:id&meal=:id` | A meal opened from a day | light | 390 × 844 |

In the pictures of dialogs and menus, the page behind stops at the bottom of the window. The site scrolls normally.

## 2. Addresses

| Address | Page | Who |
|---|---|---|
| `/` | Home: my day, the latest days of the members, then the members | everyone. A visitor has no « Ma journée » |
| `/login`, `/register` | Log in, sign up | visitors. Someone already logged in goes to `/` |
| `/forgotten-password` | Ask for a link to choose a new password | everyone |
| `/reset-password#token=…`, `/confirm-email#token=…` | What the links of the e-mails open | everyone, on any device. What follows `#` never leaves the browser |
| `/calendar#token=…` | The calendar of the restock e-mails, which their button opens | everyone, on any device. Whoever has the address sees what to buy, and nothing else of the account |
| `/users/:userId` | Public profile, on the supplements | everyone. Your own goes to `/me` |
| `/users/:userId/meals`, `/users/:userId/workouts`, `/users/:userId/days` | The other tabs of a public profile | everyone. Your own lead to `/me/meals`, `/me/workouts` and `/me/days` |
| `/users/:userId/health` | The health entries of a member | everyone, but a visitor only reads that they are for members. Your own leads to `/me/health` |
| `/me` | My profile, on the supplements | logged in |
| `/me/meals`, `/me/workouts`, `/me/days`, `/me/health` | The other tabs of my profile | logged in |
| `/me/progress`, `/me/progress/history` | My progress: my charts, then every workout that I validated. Nobody else can see them | logged in |
| `/me/health/stats` | The charts of my health entries. Nobody else can see them, even when the entries are shared | logged in |
| `/settings` | Edit my profile. `?fix-email` opens the correction of an address that is not confirmed yet, `#reminders` shows the section of the stock reminders, and `#health` the one of the health entries | logged in |
| `/feedback`, `/feedback/bugs` | The ideas and the bugs of the members | logged in |
| anything else | Page not found | everyone |

What is open on a profile is in the address, so that a link can be shared and the Back button closes it:

| Tab | Address | What it opens |
|---|---|---|
| Supplements | `?supplement=:id` | a supplement, and `&tab=stock` its second tab (`/me` only) |
| | `?add`, `?edit=:id` | the form of a supplement: empty or filled (`/me` only) |
| Meals | `?meal=:id` | a meal |
| | `?add`, `?edit=:id`, `?copy=:id` | the form of a meal: empty, filled, or filled as a new one (`/me/meals` only) |
| | `?foods` | my foods (`/me/meals` only) |
| Workouts | `?workout=:id` | a workout |
| | `?add`, `?edit=:id`, `?copy=:id` | the form of a workout: empty, filled, or filled as a new one (`/me/workouts` only) |
| | `?validate=:id` | the form that validates a workout (`/me/workouts` only) |
| | `?log=:id`, `?workout=:id&log=:id` | a validated workout, alone or above its workout (`/me/workouts` only) |
| | `?edit-log=:id` | its form (`/me/workouts` only, where `?edit=:id` is the form of a workout) |
| | `?exercises` | my exercises (`/me/workouts` only) |
| Days | `?day=:id` | a day |
| | `?day=:id&meal=:id`, `?day=:id&workout=:id` | a meal or the workout of that day. The arrow goes back to the day |
| | `?add`, `?edit=:id`, `?copy=:id` | the form of a day (`/me/days` only) |
| | `?reorder` | the order of my days (`/me/days` only) |
| Health | `?entry=:id` | a health entry |
| | `?add`, `?edit=:id` | the form of a health entry: empty or filled (`/me/health` only). The day that is chosen in it is not in the address |

« Ma progression » does the same:

| Tab | Address | What it opens |
|---|---|---|
| Charts | `?add`, `?chart=:id` | the form of a chart: from a template, or filled |
| | `?reorder` | the order of my charts |
| | `?exercises` | my exercises, to pick their muscles |
| History | `?log=:id` | a validated workout |
| | `?edit=:id` | its form |

So do the charts of the health entries, with `?add`, `?chart=:id` and `?reorder`.

An idea or a bug works the same way, on both tabs of its page: `?post=:id` opens it, `?add` the empty form and `?edit=:id` the filled one, for its author and only while it is pending. The order and the filter are not in the address.

The form of a food is a step of the form of a meal, or of my foods. It has no address: opening it must never lose the meal being typed. So are the settings of a chart that starts from a template, a task, a step of the form of a workout, and a new workout, a step of the form of a day.

A visitor who opens a page for members goes to `/login?next=…`, then comes back.

## 3. Foundations

### Colours

They are the tokens of `theme.css`. The six colours of the curves, `chart-1` to `chart-6`, and `--c1` to `--c6` in `mockup.css`, are only for the charts. They were checked for colour-blind readers in both themes, and each curve also has its own mark. Three others, `--carbs`, `--protein` and `--fat`, come from the capsules and only say what brings the calories.

### Text

Figtree everywhere, except « ≥ », which its package does not have: this sign comes from Inter, in `html/inter-signs-*.woff2`. `text-base` is 15px here. `font-strong` (650) and the other names below come from `theme.css`.

| Role | Classes | On a phone |
|---|---|---|
| Site name on the login page | `text-5xl font-bold` | hidden |
| Title of a page, title of the login forms | `text-3xl font-bold` | 26px, 30px in the forms |
| Name on a profile | `text-2xl leading-[1.2] font-bold tracking-[-0.02em]` | |
| Name in the sheet | `text-2xl font-bold` | 22px |
| Figures of the stock tab | `text-figure font-bold` | 19px |
| Title of a dialog | `text-xl font-strong` | |
| Name of a member, of the site in the bar, dose in the sheet | `text-lg`, `font-strong` or `font-bold` for the site | 16px for a member |
| Section title in the settings, title of the notifications | `text-heading font-strong` | |
| Name on a supplement card | `text-name font-strong` | |
| Strength on a card | `text-sm leading-[1.45]` | 13.5px |
| Buttons, fields, menus, descriptions | `text-base`, `font-semibold` in buttons, `font-medium` in the menu | |
| Labels, second lines, stock line, table headers | `text-sm`, `font-semibold` for labels | |
| Hints and errors under a field | `text-hint` | |
| Chips | `text-xs font-semibold` | |
| Energy at the top of a meal, of a day or of the home total, number of tasks at the top of a workout | 26px, `leading-[1.2] font-bold tracking-[-0.02em]` | |
| Energy or number of tasks at the bottom of a form | `text-xl font-bold tracking-[-0.015em]` | |
| Name in the sheet of a meal, of a workout or of a day | `text-2xl font-bold` | 22px |
| Section title on the home page | `text-xl font-strong` | |
| Title of a panel on the home page | `text-heading font-strong` | |
| Name of a meal, of a workout or of a day on a card | `text-name font-strong` | |
| Title of an idea or of a bug in the list | `text-heading leading-[1.45] font-strong` | |
| Number of votes in the sheet, or without a capsule | `text-lg font-strong` | |
| Status of an idea or of a bug | 13.5px, `font-semibold` | |
| Energy on a card, amounts under « Glucides, Protéines, Fibres, Lipides » | `text-base font-strong` | |
| Foods of a meal, tasks of a workout, times and meals of a day on a card, numbers of a member | `text-sm leading-[1.45]` | |
| « Glucides, Protéines, Fibres, Lipides », source of the values | `text-hint` | |
| Hours under the rack | `text-xs font-normal` | |
| Way back, above the title | `text-sm font-semibold text-muted-foreground` | |
| Name of a chart, name of a validated workout in the history | `text-name font-strong`, `text-base font-strong` | |
| Figures of a scale, days under a chart | 12.5px, `font-medium` for the figures | |
| Name of a health entry on a card, hours of sleep in its sheet | `text-name font-strong`, 26px `font-bold` | |
| Scores of a health entry, on a card and in the form | `text-sm`, `font-strong` or `font-semibold` for the figure | |
| Scores in the sheet of a health entry | `text-base`, `font-strong` for the figure | `text-sm` |
| Day or week to fill in, in the form of a health entry | 16px, `font-strong`, under a word of 13.5px | |
| Task in the sheet of a workout | `text-heading font-strong` | |
| Method of a task and kind of a day, in a form | `text-base leading-[1.4] font-strong`, `text-sm` for the line under it | |

Figures that line up use `tabular-nums`. The other sizes are in `html/mockup.css`.

### Sizes

- Buttons, fields and icon buttons are 44px high, and 48px in the login forms.
- `rounded-lg` for buttons and fields, `rounded-md` for the choices of a segmented control, `rounded-card` for the cards of members and supplements, `rounded-photo` for the photo inside, `rounded-cover` for the cover, `rounded-dialog` for dialogs, menus and popovers, `rounded-tile` for tiles, `rounded-panel` for settings panels.
- A page is 1208px wide at most, with 24px on each side and 40px above. The settings stop at 980px. On a phone: 16px and 26px.
- 14px between cards, 12px between members on a phone.
- Cards and panels have a border and no shadow. `shadow-lift` is only for what floats: menus, popovers, dialogs and toasts.
- Icons come from Lucide, 18px with a stroke of 1.8, and 20px in icon buttons. In the HTML, `data-lucide` gives their name.

### Icons

The sizes are above. The ones that always mean the same thing: `utensils` for a meal, `dumbbell` for a workout, `calendar-days` for a day, `pill` for a supplement, `apple` for my foods, `arrow-up-down` to reorder, `arrow-up` and `arrow-down` to move a day, a task or an exercise, `search`, and `copy` to duplicate. For the ideas and the bugs: `lightbulb` for an idea and for their page, `bug` for a bug, `arrow-up` to vote, and for each status `clock`, `hammer`, `check` and `ban`, in the order of section 6. `mail` for what arrives by e-mail and `lock` for what no longer changes. `heart-pulse` for the health entries, `eye` when they are shared and `lock` when they are private. `chart-line` for my progress, `trophy` for a record, `list-checks` for my exercises, `sliders-horizontal` to set up a chart, `ellipsis` for its menu, `table-2` for its figures, `merge` for two exercises that become one, `arrow-left` for the way back and `house` for the home page.

### Phone

The phone layout applies below 768px (`md`). What changes, besides the sizes:

- the bar shows « WDAWT » instead of the full name;
- members are in two columns, with the avatar above the name; supplements are in one;
- the cover touches the edges of the screen;
- the sheets come from the bottom, and every form takes the whole screen;
- the tabs of a profile have short names and no number, so that the five of them fit. « Mes aliments » and « Ranger mes journées » become wide buttons under them. So do « Exercices » and « Progression »;
- the latest days scroll sideways, 306px each, and stop on a card;
- tables only keep three columns: the name, the amount or the time, and the calories;
- in the forms of a meal, of a workout and of a day, each line takes two rows;
- the charts are in one column, 1, 2 or 3 on the screen. The bubble of a chart stays in the middle, and the vertical line says which day it is about;
- a line of the history has no glyphs;
- in the login pages, the strip of capsules replaces the left half;
- the filters of the ideas scroll sideways, up to the edges of the screen. The status of a post goes above its title;
- the four statuses that an admin chooses from are in two rows;
- in the form of a health entry, each scale takes the whole width, under its question.

### Languages and theme

- French and English change everything at once, without reloading, dates and numbers included. `<html lang>` follows.
- First visit: French if the browser is in French, English otherwise. The theme is the one of the system.
- The API stores neither: keep the language and the theme (`light`, `dark` or `system`) in `localStorage`. Apply the theme before the first paint, so that the page never flashes.
- What users write, such as names or descriptions, is never translated.
- English times are longer (« 8:00 AM »): their column is 60px wide on a card and 70px on the home page, instead of 40px and 44px.

### Another name for the site

A private joke between friends, which the API knows nothing about.

- It is for the member whose username is exactly `Warrashy`, with this case. For everybody else, the option does not exist and the name never changes, even in a browser that remembers the choice.
- « SPERM » is a switch at the end of the preferences, in « Edit my profile ». The browser keeps it, as `true` or `false`, in the `wdawt-sperm` key of `localStorage`: it survives a refresh, and does not follow the member on another device.
- When it is on, the navigation bar says « Support Physiologique Éthique Réalisé Manuellement » instead of « What Drugs Are We Taking », and « SPERM » instead of « WDAWT » on a phone. When it is off, the names come back at once.
- The title of the browser tab, the e-mails and the pages of the visitors keep the name of the site. These two names are the same in both languages, so they are in `src/lib/site-name.ts` and not in `locales/`.

### Motion

Only the opening and closing that shadcn/ui components already have. Nothing moves by itself, and nothing moves at all with `prefers-reduced-motion`.

## 4. Shared pieces

### Week rack

The signature of the site, on every supplement: seven capsules for the seven days of the week, from Monday to Sunday. Those of `weekdays` are full (`bg-pill`), the others empty (`bg-pill-empty`, or `bg-pill-empty-deep` on a `bg-muted` surface). A full capsule is cut into as many equal parts as `intakes_per_day`, 4 at most.

| | Capsule | Between capsules | Between parts |
|---|---|---|---|
| on a card | 10 × 28px | 3.5px | 2px |
| in the sheet and the form | 17 × 44px | 6px | 3px |

In the sheet and the form, the letter of each day is under its capsule: « L M M J V S D », 5px below, 12.5px in `muted-foreground`.

It is hidden from screen readers: the words beside it say the same thing.

### Hours rack

Twenty-four capsules, from midnight to 11 PM. A capsule is full when a meal or the workout starts in that hour, and cut in as many equal parts as there are, 4 at most. The part of the workout comes last, in `bg-pill-soft`. They spread over the whole width.

| | Capsule | Between parts | On a phone |
|---|---|---|---|
| on a card | 10 × 28px | 2px | 9px wide in the list that scrolls sideways |
| on the home page, in the sheet and the form | 20 × 44px | 3px | 9.5 × 32px, 2px |

Under the large one, « 0 h », « 6 h », « 12 h » and « 18 h » start at the left edge of their capsule. In English: « 12 AM », « 6 AM », « 12 PM » and « 6 PM ». It is hidden from screen readers. An empty rack is the empty state of a day.

### Split capsule

One capsule cut in three, in this order: carbs, protein, fat. Each part grows with the calories that it brings: 4 for a gram of carbs or of protein, 9 for a gram of fat. 10px high on a card, 14px in a sheet and on the home page, 2px between the parts, 3px wide at least. When nothing brings calories, it is empty (`bg-pill-empty`, or `bg-pill-empty-deep` on a `bg-muted` surface). It is hidden from screen readers: the figures beside it say the same thing.

### Figures

Carbs, protein, fibre and fat, always in this order. A small capsule of 5 × 11px in front of the name repeats the colour of the part. Fibre has only an outline: it is not in the capsule.

### Capsule pattern

Two-tone capsules, for the login pages and for profiles without a cover. Each pair of digits gives one capsule: `12` is `bg-art-1` above `bg-art-2`. The order is fixed, never random, and the pattern is hidden from screen readers.

| Where | Layout | Pairs |
|---|---|---|
| Login, left half | 7 columns, 148px high, 14px and 18px apart, the first row cut by the top of the window | `12 43 15 31 24 53 13 34 21 42 13 25 41 32 51 23 34 12 45 13 21 14 35 23 41 12 53 31` |
| Login on a phone | 9 columns, 104px high, 8px apart | `12 45 15 51 24 21 42 14 25` |
| Default cover | columns of 56px or more, 132px high, 12px and 16px apart, the first row cut | `42 34 24 43 34 42 23 34 42 43 24 43 32 24 42 34 24 43 24 42 34 42 43 24 32 42 34 24 43 42 34 24 23 43` |

### Avatar

The picture, or the first letter of the username on `bg-accent`. It measures 40px in the bar and the menu, 52px on a member card (76px on a phone), 28px on one of the latest days, 88px on a profile with a 4px border of the page colour, and 76px in the settings.

### Navigation bar

`DropdownMenu`, `Popover`, `Button`, `ToggleGroup`. It scrolls with the page.

- **Left:** the avatar, which opens the profile menu, then the bell, which opens the notifications.
- **Centre:** the logo (`images/logo.svg`, drawn with `--primary` and `--pill-soft`) and the name of the site, which lead to `/`. A phone shows « WDAWT ». One member can read another name there: see [Another name for the site](#another-name-for-the-site).
- **Right:** a moon in light mode or a sun in dark mode, which changes the theme.
- **Visitor:** « Se connecter » and « Créer un compte » on the left, the language button and the theme on the right.

The profile menu holds the avatar, the username and the e-mail address, then: the home page (« Accueil »), view my profile, edit my profile, my progress (« Ma progression »), add a supplement (« Ajouter un complément »), create a meal (« Créer un repas »), create a workout (« Créer une séance »), create a day (« Créer une journée »), fill in a health entry (« Remplir ma fiche Santé »), the ideas and the bugs (« Idées et bugs »), the language, and log out, which leads to `/login`. Choosing a language keeps the menu open.

### Address to confirm

A band under the bar, on every page, as long as `email_verified` is `false`. « Recevoir un lien » sends one, and the band then says where: `email.reminded`. « Corriger l'adresse » opens `/settings?fix-email`.

### Way back

An arrow and the name of a page, just above the title, the same on every page: « Mon profil ». Screen readers hear `back.to`. It is a link.

- **Where it leads:** the page one comes from on the site, as it was: its tab, its filters, the day that was chosen and the place in the page. It is a step back in the history of the browser, so that both agree. A profile gives its username, and the others `back.home`, `back.me`, `back.progress`, `back.settings` or `back.feedback`.
- **Without any,** such as a shared link: a public profile, my profile and the ideas lead to the home page, my progress and the settings to my profile.
- The home page has none: everything starts there. The login pages and the page of the calendar only have one when one comes from a page of the site.
- The tabs of a page, and what opens above it, are the same page. Going again to a page forgets the ones that came after it: the way back never goes round in circles. Logging out forgets them all.
- **A window that another page opens on my profile,** such as a meal of the home page: closing it goes back to that page, which keeps its place. Once something was saved or deleted, my profile stays, with its toast. It does not count as a page one came from.

**Windows, one above another:**

- « Annuler » goes back to the window under it: from the form of a meal to its sheet. The cross, the background and the Escape key close them all.
- A sheet that opens above another one, such as a meal of a day, has the same arrow before its name, `back.step`. So does the form of a chart, `chartForm.backToTemplates`.
- The Back button of the browser always goes one step back.
- An address that opens nothing, because what it asks for was deleted or cannot be done yet, gives its place to its page.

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

The whole card is one link, whose border becomes `pill-soft` on hover.

- On the left, its image. Everything else is on its right. Since v0.9.0, the API always gives one. The mockups drawn before still show a `pill-bottle` icon on `bg-muted` for « Électrolytes », which has no `image_url` in `demo.json`.
- The name, then `strength` if there is one, on one line that ends with an ellipsis.
- The week rack, then the dose in words (section 6).
- On your own profile, the stock line (section 6). On the others, `timing` if there is one.

### Supplement sheet

`Dialog` of 880px at most on a computer, `Drawer` from the bottom on a phone. On the left, the photo and the dose. On the right:

- **For everyone:** the name, `strength`, `timing` and `description` (keep its line breaks). A button opens `purchase_url` in a new tab and names the shop: the host without `www.`. The code is copied on click, and its icon becomes a tick for 2 seconds.
- **Its nutrition and its meals:** two lines between « Moment » and « Description ». « Valeurs », when there is a nutrition: « 113 kcal, 24 g de protéines, 1,5 g de glucides, 1,2 g de lipides par dose ». « Repas », when a meal uses it: their names.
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
| Image | `default_image` | one of the images of the site |
| Name | `name` | required, 100 characters at most |
| Strength | `strength` | 100 characters at most |
| Amount | `dose_amount` | required, more than 0, 3 decimals at most. Accept both the comma and the point |
| Unit | `dose_unit` | `capsule`, `tablet`, `gram`, `milliliter`, `scoop`, `drop` or `sachet` |
| Times a day | `intakes_per_day` | from 1 to 100, with minus and plus |
| Days you take it | `weekdays` | seven buttons, from « Lun » to « Dim ». Several can be chosen, and one at least stays: clicking the last one does nothing |
| When you take it | `timing` | 200 characters at most |
| Where to buy | `purchase_url` | an address in `http://` or `https://` |
| Affiliate code | `affiliate_code` | 100 characters at most |
| Description | `description` | 2000 characters at most |

- **Its image:** the form always shows the one that the supplement will have.
  - Without any choice, it follows the name while it is typed, and the unit when no name matches. « Auto » says so. The API finds it: ask it 200 ms after the last letter, and keep the former image until it answers.
  - « Photo » opens the files of the device. « Images » opens the images of the site.
  - Once a photo is sent or an image is chosen, the bin gives it up: the automatic image comes back. The last choice wins.
  - It is only saved with the rest of the form, and it counts as something typed.
- **The images of the site** are a step of the form, like the food of a meal. The arrow, Escape and a click outside go back to the form, which keeps what was typed. Choosing one goes back too.
  - They are in the order of the API, with their name in the language of the site. The one that the supplement has is marked.
  - The search ignores the case and the accents, and looks in both languages and in the other words of each image. Those whose name matches come first. Escape empties it before it leaves.
  - The window keeps its height, whatever is found.
- An empty form starts with 1 capsule, once a day, every day.
- The week rack and the dose in words follow what is typed.
- **Nutrition:** after the dose, « Ajouter les valeurs nutritionnelles » opens five fields for one unit of the supplement (« Valeurs nutritionnelles pour 1 dose »), or for 100 g or 100 ml when it is counted in grams or in milliliters. Calories, carbs, protein and fat go together: all or none.
- When editing, a line says that the new dose starts today. The unit is locked by a purchase, by a meal, or by both. The reason changes: `form.unitLocked`, `form.unitLockedByMeals` or `form.unitLockedByBoth`. There is a purchase when `estimated_stock` is not `null`.
- **Deleting it** says how many meals lose it: `supplement.deleteTextInMeals`, or `supplement.deleteText` when none uses it.
- A click outside does not close the form once something was typed.

### Meal card

Same grid, padding and hover as a supplement card. The whole card is one link.

- The name and, on its right, the energy.
- The short names of its foods (section 6), on one line that ends with an ellipsis.
- The split capsule and the figures.
- After a line at the bottom, the pictures of its supplements (28px) and their names, on one line.

A meal without food says « Seulement des compléments », then lists each supplement with its picture (32px) and its amount. A meal that brings no calories has no energy, no capsule and no figures.

### Glyph of a task

The signature of the site again: a task is drawn with one capsule for each set or round, 12 at most, 8px wide, 3px apart, in 26px. It is hidden from screen readers, and the words are always beside it.

| Method | Capsules |
|---|---|
| Classic | as many as sets, all of the same height |
| Top set / Back-off | the first one at full height in `bg-pill`, the others at 68% in `bg-pill-soft` |
| Drop set | from the full height down to 40% |
| Bi-set, superset, circuit | as many as rounds, each cut in as many equal parts as there are exercises, 5 at most |

The glyphs of a workout, 8 at most, follow each other on a line: its strip.

### Task in words

| | French | English |
|---|---|---|
| The same set several times | « 4 × 10 à 30 kg, repos 1 min 30 » | « 4 × 10 at 30 kg, rest 1 min 30 » |
| Without weight | « 4 × 8 au poids du corps » | « 4 × 8 at bodyweight » |
| Weights that change | « 3 séries, de 25 à 15 kg », from the first to the last. When they go up and down, from the lowest to the highest | « 3 sets, from 25 to 15 kg » |
| Top set / Back-off | « 1 × 5 à 60 kg, puis 3 × 8 à 50 kg » | « 1 × 5 at 60 kg, then 3 × 8 at 50 kg » |
| Bi-set, superset | « 3 séries, repos 1 min 30 après les deux » | « 3 sets, rest 1 min 30 after both » |
| Circuit | « 3 tours, repos 1 min après chaque tour » | « 3 rounds, rest 1 min after each round » |
| On a card | « 1 + 3 », « 4 × 10 », « 3 séries », « 3 tours » | « 1 + 3 », « 4 × 10 », « 3 sets », « 3 rounds » |

- A rest of 0 is « sans repos ». The rest is only written when all the sets have the same one. In a line of a form, « après les deux » is left out.
- The exercises of a bi-set or of a superset are joined: « Curl + Dips ». Those of a circuit, and of a whole workout, are a list that keeps their first words, like the foods of a meal.

- A range is « 8-12 »: « 4 × 8-12 à 30 kg ».

### Workout card

Same grid, padding and hover as a meal card. The whole card is one link.

- The name, « 5 tâches », then its description on one line, or its exercises when it has none.
- Its strip.
- Its first 5 tasks: exercises and sets. Then « et 2 autres ».
- At the bottom, the days that hold it, with `calendar-days`: those of the same member, and only when there are some.

### Workout sheet

`Dialog` of 720px at most on a computer, `Drawer` from the bottom on a phone.

- The name, then `description` with its line breaks.
- A `bg-muted` band: « 5 tâches », « 8 exercices » and the strip.
- Each task: its rank, its exercise or its rounds, its glyph, a chip with its method, then a table. One row for each set, or for the same set several times in a row: « 1 à 4 », « Top set », « Back-off 1 à 3 ». For a bi-set, a superset or a circuit, one row for each exercise, without a rest.
- The days that hold it: « Dans 1 journée : Journée ON Push, à 18:00 ».
- For its owner, in the band: « Valider la séance », or `workout.validateAgain` on the same day. Under it, when it was last validated, with « Voir » which opens it above: `workout.lastDone`, `workout.doneToday` or `workout.neverDone`.
- **For its owner:** delete, duplicate, edit. **For an admin,** on someone else's: delete. Nothing for the others.

### Workout form

`Dialog` of 720px at most, the whole screen on a phone.

- The name, the description, the tasks, then a total: « 5 tâches », « 8 exercices » and the strip.
- A line has the glyph, the exercises, the method and the sets of a task. It opens the task. Two buttons move it, and a cross removes it at once.
- « Ajouter une tâche » asks for its method first: six choices, each with its glyph and one sentence. The way back changes nothing.
- A workout needs a name and a task, 50 at most.
- Duplicating opens the form with « (copie) » after the name, and creates another workout.

### Task form

It takes the place of the form of the workout, whose content waits behind. « Retour à la séance » changes nothing, and asks first when something was typed. « Ajouter à la séance » or « Valider la tâche » brings it back in the workout, which is only saved with its own button.

| Method | A new one | Fields |
|---|---|---|
| Classic | 4 sets of 10, 90 s | an exercise and 1 to 50 sets |
| Top set / Back-off | 1 set of 5, 180 s, then 3 of 8, 120 s | an exercise, its top set and 1 to 49 back-off sets |
| Drop set | 3 sets of 10, 90 s after the last one | an exercise and 2 to 50 sets |
| Bi-set, superset | 3 rounds of 12, 90 s | two exercises, their rounds (1 to 50) and one rest |
| Circuit | 3 rounds of 3 exercises, 15 times each, 60 s | 2 to 20 exercises, their rounds (1 to 50) and one rest |

- A set has a weight in kg (more than 0, 3 decimals at most, and nothing at bodyweight), a number of times (1 to 1000) and a rest in seconds (0 to 3600, and nothing is 0).
- **The first line fills the next ones,** as long as they still say the same: typing 60 in the first set writes it in the four. For a top set, the first back-off set does. For a drop set, only the number of times follows.
- One more set copies the last one. One less takes it away.
- « Changer » goes back to the choice of the method. What was typed stays, as far as the new method has a place for it.
- **A drop set whose weight does not go down** gets a warning, `task.notLighter`. It is saved all the same.
- **The name of an exercise,** 100 characters at most, is looked for in my exercises while it is typed: 6 at most, the most often done first, each with its best set or its workout. The case does not count, nor do the accents to find one. A name that is not there adds an exercise to the list. A block says so, and asks for its muscle, already suggested from the name (section 6).
- **Repetitions** are a number, or a range such as « 8-12 ». A comma, a point or a space becomes a dash, because a phone keypad has none.
- At the bottom, the glyph and the words of the task follow what is typed.

### My exercises

`Dialog` of 880px at most, the whole screen on a phone. An exercise belongs to one member, and lives longer than the workouts that use it.

- A line for each exercise: its name, its workouts or `exercise.inNoWorkout`, its muscle, which is saved at once, the last time it was done and its record. A phone only keeps the name and the muscle. The pencil renames it, and the bin deletes it. The search ignores the case and the accents.
- **Without a muscle,** its sets count for nobody. A note says how many there are, and « Les remplir d'après les noms » fills in the ones that the site can guess.
- « Créer un exercice » asks for a name and a muscle. With the name of another one, the site says so and creates nothing.
- **Renaming** changes the name everywhere: in the workouts, in the history and in the charts. With the name of another exercise, the two become one, after `exercise.mergeText`. One that left the list is only known by the API: then the site offers it after its answer.
- **Deleting:** an exercise that a workout uses stays, and the window names its workouts. One that was done leaves the list, and its history stays. One that was never done is deleted. **Created again** with the same name and the same muscle, or without a muscle, it comes back with its history. With another muscle, it is another exercise, which starts from nothing: `exercise.hideText` says so.

### Validate a workout

`Dialog` of 720px at most, the whole screen on a phone.

- The day, today at first, and never a day to come. Then the tasks of the workout, with as many sets as planned, or as many as there are rounds.
- **The fields start from the last time** the exercise was done with this method, up to that day. Otherwise, from the workout, with the least of a range. Above them, `log.last`, `log.lastAs` when it was done with another method, or `log.firstTime`. Beside each set, what was planned.
- A set has a weight in kg, or none at bodyweight, and **a whole number of times**, never a range. The first line fills the next ones, like in the form of a task.
- A set that was not done is removed, and one more can be added. Without its top set, a task becomes a classic one: its first back-off set is no heavy set. An exercise without any set is not saved: `log.skipped`.
- At the bottom, the number of sets, then the sets of each muscle.
- **The workout never changes:** what was done is something else. Saving opens the validated workout, with « Séance validée ».
- The same form edits a validated workout, from its sheet.

### Validated workout

`Dialog` of 720px at most, `Drawer` from the bottom on a phone.

- The name of the workout on that day, and the day in words. Renaming or deleting the workout later changes nothing here.
- The band: « 26 séries », `log.improved` for the exercises whose best set is better than the last time, the strip, then the sets of each muscle.
- The records of that day, 3 at most, then `log.moreRecords`. A record is a set heavier than ever for this exercise with this method, or longer than ever without a weight.
- Each task, with a table for each exercise: the set, its weight, its repetitions, and what was done at the same place the last time.
- Delete and edit. Right after validating: edit, and « Voir ma progression ».

### Chart

A card that only draws: every number comes from the API.

- Its name, or one written from its settings (section 6), then one line in words: the indicator, the methods, the workouts and the step.
- **The legend:** one button for each curve, which hides it or shows it: its mark, its name, its last value and the change since the first one. Not for the bars of a single curve.
- **Curves:** 2px, with a mark at each point when there are few of them, and always on the last one. The marks tell the curves apart without the colours. **Bars:** 24px at most, the current week or month in half tone.
- **The scale** has round steps, 4 at most, or 2 on a small chart, and only starts at 0 for bars, for a change in % and when it is asked. Under it, 7 days at most.
- **The goal** is a dashed line with its value.
- **Two indicators** are one above the other, over the same days, each with its scale. Never two scales on the same drawing.
- **The pointer,** a finger or the arrow keys pick a day: a line and a bubble with the value of each curve.
- « Configurer » opens its form. Its menu shows the figures in a table, duplicates it or deletes it.
- **The week by muscle:** a capsule for the sets of each muscle, and a mark for the usual week of the period, or for the goal. Two buttons go to the other weeks. The bubble gives the exercises behind a number.
- **Nothing to draw:** `chart.needsChoice`, `chart.sayMuscles` with a button that opens my exercises, `chart.nothingInPeriod`, `chart.noWeight` when every set was done at bodyweight, or `chart.nothingYet`. Under a chart: the exercises without a muscle, the curves that are not shown, a single point, or the week that is not over.

A chart of the health entries is the same card, with these differences:

- **One to six indicators:** the weight, the hours of sleep, and the five scores.
- **One scale for each unit,** one above the other, over the same days: the kilos, the hours, and the scores together. Each one has its name above it, « Poids, en kg », as soon as there are two. With three of them, the chart is higher rather than flat. A chart in % has only one.
- The scores always go from 0 to 10, so that two charts compare at a glance. The hours have steps that a clock has, such as 30 minutes, 1 hour or 2 hours, and are always short beside the scale, in English too: `healthChart.timeTick`.
- **No answer is not 0:** the curve goes from one answer to the next, and the bubble and the table say nothing, or « – ». A score of 0 has a mark on the line, and a thin bar.
- The table starts with the average, the lowest and the highest.
- Under a chart: `healthChart.onePoint`, or `healthChart.mixedScores` when a high score is good news for one curve and bad news for another. Nothing to draw: `chart.nothingInPeriod` or `healthChart.nothingYet`.

### Form of a chart

`Dialog` of 1120px at most: the choices on the left, the chart on the right, which follows them at once. On a phone, the whole screen, with the chart at the top.

- « Ajouter un graphique » starts with six templates. The arrow comes back to them.
- **Muscles or exercises,** in one search: 20 exercises at most. A weight or repetitions need one of them, because 100 kg at the squat and 8 kg at the curl make nothing. The volume, the intensity and the number of workouts add up without any.
- **Methods:** those that were used. **What is compared:** one or two indicators. A third one replaces the second. **Display:** curves, bars, or the week by muscle for a volume without any exercise. **Period:** the one of the page, or its own.
- « Plus d'options »: real values or the change in %, one point per workout, week or month, one curve per method, exercise, muscle, workout or for everything, only some workouts, a goal, which a change in % does not have, the marks, the trend, and a scale that starts at 0.
- **The name** is optional, and its placeholder is the one that the site writes.
- **The colours:** six, one for each curve. Two curves never share one: they swap. A curve keeps its colour when the others change.
- The API draws what is typed 300 ms after the last change. What it does not keep any more, such as a split that makes no sense, is what it answers.

The form of a chart of the health entries is the same dialog, with these differences:

- **The templates:** « Mon poids », « Mon sommeil », « Poids et sommeil », « Stress et fatigue », « Toutes mes notes » and « Partir de zéro ».
- **What is compared:** seven chips, from one to six. The last one cannot be taken out, and with six of them the seventh one waits, as `healthChartForm.fullHint` says. They keep the order of the form. Alone, an indicator says what it is, or what the ends of its scale mean.
- **Display:** curves or bars.
- « Plus d'options »: real values or the change in %, one point per entry, week or month, a goal, the marks, the trend, and a scale that starts at 0 for a weight or a duration. The goal is for the first indicator, and goes away with it. A duration is typed in hours, « 7,5 », and kept in minutes.

### Kind of a day

| `kind` | Name in the form | Chip | Holds |
|---|---|---|---|
| `diet` | Diet (OFF) | OFF, on `bg-muted` | meals |
| `diet_and_training` | Entraînement + Diet (ON), « Training + Diet (ON) » | ON | meals and a workout |
| `training` | Entraînement, « Training » | Entraînement, « Training » | a workout |

### Day card

- The name and the energy, or « 4 tâches » for a day that only holds a workout. Then the chip of its kind and « 5 repas et 1 séance, de 08:00 à 22:30 ».
- The hours rack.
- Its first 6 lines, in the order of their times: the meals with their energy, without its unit, and the workout with its number of tasks. A day that only holds a workout goes on with its first 5 tasks. Then « et 2 autres ».
- At the bottom, the split capsule, the figures and the pictures of its supplements, each one once, 10 at most. A day that only holds a workout has its strip instead.

Among the latest days, the avatar (28px), the name of the member and the age come first: « **Nadia**, hier ».

### Meal sheet

`Dialog` of 880px at most on a computer, `Drawer` from the bottom on a phone.

- The name, then `description` with its line breaks.
- A `bg-muted` band: the energy, the weight of its foods (« 335 g d'aliments », where a milliliter counts as a gram), the split capsule and the figures. It is not there when nothing brings calories.
- A table of its foods, then one of its supplements. A food that is counted shows its pieces, then its weight under them, smaller: « 2 pièces » and « 120 g ». The second only has values for the supplements that have a nutrition, and no other column than the amount when none has.
- « Valeurs des aliments : table Ciqual 2025, Anses. » when a food comes from the catalogue. This line must stay: it names the source of the values.
- **For its owner:** delete, duplicate, edit. **For an admin,** on someone else's: delete. Nothing for the others.

### Day sheet

Same frame and same buttons. The chip of its kind follows the name. After `description`, the band has « 5 repas » under the energy. Then come the large hours rack and one table: time, meal, energy and figures. The workout has its row there, at its time, with its exercises and « 5 tâches, 8 exercices », and no figures. Its name opens the workout above the day. Under the name of a meal come the short names of its foods, then its supplements with their amounts. The name opens the meal. The source of the values is only in the sheet of a meal.

A day that only holds a workout has no band and no table: a `bg-muted` line opens the workout, and its tasks follow, as in its own sheet.

**A day whose workout was deleted** keeps its kind and its time. « Séance à choisir » (`day.workoutGone`) takes the place of the name, with `day.workoutGoneText` under it. It opens the form of the day for its owner, and nothing for the others.

### Meal form

`Dialog` of 720px at most, the whole screen on a phone. The title, the total and the buttons stay in view while the fields scroll.

| Field | Sent as | Rule |
|---|---|---|
| Name | `name` | required, 100 characters at most |
| Foods | `foods` | an amount in grams or in milliliters, more than 0, 3 decimals at most. Accept both the comma and the point. For a food that is counted, a number of pieces and the weight of one, same rule: `pieces` is that number, and `quantity` what they weigh in all |
| Supplements | `supplements` | an amount in the unit of the supplement, same rule |
| Notes | `description` | 2000 characters at most |

- **Search.** A `combobox` whose results open under the field and push the rest down. It starts at 2 letters and shows 5 foods at most, with their calories for 100 g and « Perso » on your own. Foods already in the meal are left out. The last line creates a food: « Créer un aliment », or « Créer « kéfir » » when nothing was found, and the name is then filled in: « Kéfir ».
- **Choosing a food** adds a line with 100 and empties the search. The line shows « 155 kcal pour 100 g », the amount, its unit, the calories of that amount and a cross.
- **The unit** is « g » or « ml », as the food says, or « pièces ». With « pièces », a second row asks what one weighs, and says what they weigh in all: « 1 pièce pèse 50 g, soit 150 g en tout ». Half a piece is « 0,5 pièce ».
  - The weight of a piece starts from `piece_weight` of the food. A food without one leaves the field empty, with `meal.pieceHint` beside it. It can always be changed: what is typed only counts for this meal.
  - Choosing « pièces » right after typing a number keeps this number: « 3 », then « pièces », is 3 pieces. Otherwise, the weight that was there becomes the nearest whole number of pieces, and 1 at least.
  - Going back to « g » keeps the weight in all. When nothing was typed in between, both units give back exactly what was there: 140 g are 3 eggs, then 140 g again.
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
| Weight of a piece | `piece_weight` | in the unit of the food, more than 0, or empty. The meals start from it, and those that already count this food do not change |

### My foods

`Dialog` of 880px at most: a table of your own foods for 100 g or 100 ml, with a button to edit and one to delete each of them, then « Créer un aliment ». Correcting a value corrects every meal that uses it.

### Day form

Same frame as the form of a meal.

- The kind of the day, the name, the large hours rack on a `bg-muted` panel, which follows what is typed, the workout, the meals, the notes, then the total.
- **The kind is a `radiogroup`** of three choices, with the icons of what it holds. It decides which of the two parts are there. What is typed in the other one stays until the form is closed. A new day starts on « Diet (OFF) », or on « Entraînement » for a member who only has workouts.
- **The workout** is one line: its time, 18:00 at first, and one of yours. There is one workout a day. « Créer une séance » opens the form of a workout in the place of this one. It is created at once, then chosen in the day, whose content waited behind.
- **A kind that has no place for what the saved day holds** says so before it is saved: `day.leaves`. Nothing is deleted.
- The total is the energy and the figures or, for a day that only holds a workout, « 4 tâches », « 6 exercices » and the strip.
- A line has a time (the native field of the browser), a meal chosen among yours, its energy and a cross.
- « Ajouter un repas » proposes 08:00, then 4 hours after the last line, 23:00 at most, and the first of your meals that is not in the day yet.
- The lines keep their place while you type. Once saved, the meals are always in the order of their times.
- The same meal can come back at another time, and two meals can share a time. The same meal twice at the same time is refused at once.

### Order of my days

`Dialog` of 480px at most: one line for each day, with buttons to move it up and down. « Enregistrer » sends the order. The first day is the one that opens on the home page. The charts have the same one, with `chart.reorderTitle` and `chart.reorderHint`.

### Scores

A score is out of ten: ten capsules, as many full as the score, and the figure beside them. There is no new colour. Full ones are `bg-pill` for the quality of the sleep and of the digestion, where high is good, and `bg-fat` for the stress, the pain and the fatigue, where high is hard. Empty ones are `bg-pill-empty`, or `bg-pill-empty-deep` on a `bg-muted` surface. The capsules are hidden from screen readers, who hear « 7 sur 10 ».

| | Capsule | Between capsules | On a phone |
|---|---|---|---|
| on a card and on the home page | 8 × 18px | 3.5px | |
| in the sheet | 13 × 26px | 5px | 8 × 20px, 3.5px |

No answer is not 0: `health.noAnswer` takes the place of the capsules.

### Health entry card

Same grid, padding and hover as a supplement card. The whole card is one link.

- Its day or its week, then « 7 h 20 de sommeil », or `health.sleepUnknown`. The weight follows when there is one: « 7 h 20 de sommeil, 64,2 kg ». Without it, nothing says that it is missing. The home page has the same line.
- The five scores, with their short names: sleep, digestion, stress, pain, fatigue.
- After a line at the bottom, where it is sore on one line, then its notes on two lines at most. Neither is there without an answer.

### Health entry sheet

`Dialog` of 640px at most on a computer, `Drawer` from the bottom on a phone.

- Its day or its week, then « Fiche quotidienne » or « Fiche hebdomadaire ».
- A `bg-muted` band: the hours of sleep and their quality.
- The four other scores, with their whole names.
- The weight, only when there is one.
- The soreness: where, « Oui » without more, « Aucune », or `health.noAnswer`. Then the notes, with their line breaks.
- **For its owner:** delete and edit. **Nothing for the others,** admins included.

### Health entry form

`Dialog` of 640px at most, the whole screen on a phone. The title and the buttons stay in view while the fields scroll.

| Field | Sent as | Rule |
|---|---|---|
| The day or the week | `period`, `starts_on` | one of those that `GET /users/me/health-periods` gives: today and the 6 days before, or this week and the previous one |
| Weight | `weight_kg` | in kilograms, more than 0 and 500 at most, 3 decimals at most. Accept both the comma and the point. For a week, its average |
| Hours of sleep | `sleep_minutes` | hours and minutes, 24 h at most, 59 minutes at most. For a week, the average of a night |
| The five scores | `sleep_quality`, `digestion_quality`, `stress_level`, `pain_level`, `fatigue_level` | from 0 to 10 |
| Soreness | `has_soreness` | yes or no |
| Where | `soreness_areas` | only with « Oui », 500 characters at most. A free text, which the common areas help to write |
| Notes | `notes` | 2000 characters at most |

- **No answer is required, but one is needed:** « Réponds à au moins une question. » An answer that is taken back is sent as `null`, never as 0.
- The days go from the oldest to today. A capsule under each one is full when it is filled in. An empty form starts on today or, when it is filled in, on the last day that is not.
- **Choosing a day that is filled in** opens its entry, and « Enregistrer » then edits it. The title follows. When something was typed, a confirmation comes first. Between two days that are not filled in, what was typed stays.
- An entry that is older than those days, or of the other frequency, still changes: the form then has no choice of day.
- Each scale is a `radiogroup` of eleven choices. Below the one that is chosen, those from 1 are tinted. A click on the chosen one takes the answer back.
- « Non » and « Oui » are taken back the same way. « Non » forgets where it was sore.
- A common area adds its name at the end of the text, or removes it. What was typed stays as it is.
- At the bottom, a line says who reads the entry, as the setting says for all of them, and « Changer » opens `/settings#health`.

### Status of an idea or of a bug

A chip with an icon: `bg-muted` while it is pending, `bg-warning` in progress, `bg-accent` when it is done, and only an outline when it is declined. An idea is « Appliqué », a bug is « Corrigé ».

### Votes

One capsule of 48 × 72px, cut in two like those of the week: the arrow on top, the number below. The top is `bg-pill-empty`, and `bg-primary` with your vote. The whole capsule is one button, whose name says what it does, for which post, and its number of votes. A click votes, another one takes the vote back. Where you cannot vote (section 6), only the number and « votes » are left. After a vote the post keeps its place, until the list is asked again.

### Post card

The votes on the left. The rest opens the post: its title and its status, one line of its text (two on a phone), then its author with their picture (24px) and its age. Yours says « Toi ». A post whose author deleted their account says « Compte supprimé », without a picture.

### Post sheet

`Dialog` of 640px at most on a computer, `Drawer` from the bottom on a phone.

- Its status, its title, its author and its age, then its text with its line breaks. When it is declined and an admin said why: `feedback.reason` and that text.
- A `bg-muted` band: the number of votes and, under it, `feedback.askIdea` or `feedback.askBug` before you vote, `feedback.voted` after, `feedback.ownPost` on yours and `feedback.votesClosed` once it is done or declined. On its right, « Voter » or « Retirer mon vote ».
- **For its author:** delete and edit, as section 6 says. In progress or done, a line says why nothing changes any more.
- **For an admin,** on any post: the four statuses, « Enregistrer », which stays off until something changes, and delete. « Abandonné » opens a field to say why, 500 characters at most, that everyone reads. It is optional. No other status has one.

### Post form

`Dialog` of 640px at most, the whole screen on a phone.

| Field | Sent as | Rule |
|---|---|---|
| Idea or bug | `category` | `idea` or `bug`. It starts with the tab that is open, and the title of the form and the examples follow it |
| Title | `title` | required, 100 characters at most |
| Description | `description` | required, 2000 characters at most |

When an admin takes the post while its author edits it, the API refuses the change (`feedback_locked`). What was typed stays on the screen, with `feedback.lockedTitle` and the new status, and only « Fermer » is left.

### Confirmations and toasts

- `AlertDialog` before deleting a supplement, a meal, a workout, a day, one of your foods, a health entry, an idea or a bug, an exercise, a validated workout, a chart, an account, or your own account, before sharing your health entries again, and before changing the secret address of your calendar. Leaving a form in which something was typed asks for a confirmation too. Nothing else does.
- The question names what loses it: « Ce repas est dans 3 journées : Journée ON Push, Journée OFF et Dimanche en famille. Il en sera retiré. » `Intl.ListFormat` writes the list. The title is always `supplement.deleteTitle`: « Supprimer Journée ON Push ? ». The days of a workout keep their time: `workout.deleteUsed`, or `workout.deleteUsedAdmin` for an admin. A day says what stays, by its kind: `day.delete_diet`, `day.delete_diet_and_training` or `day.delete_training`. A workout that was deleted does not stay: `day.delete_diet`, or `day.deleteEmpty` without any meal.
- Toasts stay at the bottom right for 4 seconds, or 6 when they have a button, with a tick on `bg-foreground`.
- After an action on a meal, a workout or a day: `meal.added`, `workout.added` and `day.added`, with « Voir » which opens it, `meal.deleted`, `workout.deleted`, `day.deleted` and `day.reordered`. A workout that is created from a day says nothing: it is there, already chosen. An edit says `common.saved`.
- A workout that was already validated adds `workout.deleteKeeps` to its question.
- After an exercise: `exercise.created`, `exercise.renamed`, `exercise.merged`, `exercise.hidden` or `exercise.deleted`. After a chart: `chart.added`, `chart.duplicated` with « Configurer », `chart.deleted` and `chart.reordered`. After deleting a validated workout: `log.deleted`. Validating or editing one says it beside its name, in its sheet.
- After a health entry: `health.saved`, with « Voir » which opens it, and `health.deleted`. The title of the question is `health.deleteDayTitle` or `health.deleteWeekTitle`.
- After an idea: `feedback.ideaSent`, with « Voir » which opens it, `feedback.ideaDeleted`. After a bug: `feedback.bugSent` and `feedback.bugDeleted`. An admin gets `feedback.statusSaved`.
- After a link to confirm the address, sent from the settings: `email.linkSent`, with that address. « Mot de passe actuel oublié ? » says `auth.sentAgain`: the API never says if a link left.
- After the restock e-mails: `settings.emailsOn` or `settings.emailsOff`, and `common.saved` for the threshold. After the calendar: `calendar.changed` for its address, and `calendar.downloaded` for the file.

## 5. Pages

### Log in and sign up

Two halves on a computer. The language and the theme can be changed at the top right.

- Signing up logs in directly. Both lead to `next`, or to `/`.
- « Voir les membres sans me connecter » leads to `/`.
- Errors appear under the field they are about (section 7).
- Signing up sends a link to confirm the address. Nothing waits for it: the account works at once.
- « Mot de passe oublié ? » leads to the next page, with the address already typed.

### Forgotten password

Same frame as the login page.

1. `/forgotten-password` asks for the address of the account. The answer is the same whether it has one or not: the page always says « Regarde tes e-mails », and never tells who has an account. « Renvoyer le lien » asks again and says `auth.sentAgain`. « Changer d'adresse » goes back to the field.
2. The link of the e-mail opens `/reset-password#token=…`, which asks for the new password. It works once, for one hour.
3. Then every device is logged out, this one too. The page leads to `/login`, which says `auth.passwordChanged`.

With a link that no longer works, or without a token, the page says so and offers a new one.

### Address to confirm

The link of the e-mail opens `/confirm-email#token=…`, on any device and without logging in. Only the button confirms the address: some mailboxes open the links by themselves. It works once, for 24 hours. With a link that no longer works, the page leads to `/login`: a member then has the band of section 4.

### Home

**My day**, for a member:

- The title, the date of the day, and « Créer »: a meal, a workout, a day, a supplement or a health entry. It opens the form on your profile.
- The first of your days (section 4). A segmented control shows the others, and scrolls sideways when they are many. The next visit starts again with the first one.
- « Modifier » opens the form of the day that is shown. It is not there on a phone.
- The large hours rack, then the meals: time, name, foods, supplements with their amounts, energy. The workout is among them at its time, with its exercises and « Entraînement, 5 tâches ». « Prochain » marks the first one from now on. A meal opens in `/me/meals?meal=:id`, and a workout in `/me/workouts?workout=:id`. « Séance à choisir » opens the form of the day.
- A day that only holds a workout lists its tasks under it, with their glyphs, their words and their methods. A phone leaves the methods out.
- On the right, or below on a phone: the total of that day, « À racheter », then « Santé ». A day that only holds a workout has no total.
- « Santé », under « À racheter »: your entry of today, or of this week, as on a card but without the soreness and the notes. A click opens its sheet on your profile. When it is not filled in, one sentence says so and a button opens the form: `health.intro` and `health.fillFirst` until the first entry, then `health.missingToday` or `health.missingThisWeek` and `health.fill`. « Mes fiches » leads to `/me/health`, from the first entry.
- « Ma séance », above « Santé »: the workout of the day on screen, when it was last validated, its strip, and « Valider la séance ». Once it is validated today, « Validée, 26 séries, 5 records » opens it. « Ma progression » leads to `/me/progress`. It is not there without a workout, or when it was deleted.
- « À racheter » lists your supplements that are out of stock or run out within 7 days, the most urgent first, with the words and the colours of the stock line. Each one opens its stock tab.

**Latest days of the members:** the 3 latest ones of the others, from the newest. A card opens `/users/:userId/days?day=:id`.

**Members,** under a section title:

- All the users, sorted by the API, with their total number beside the title. Load 48, then « Voir plus » while there are more.
- A card shows the avatar and, on its right, the username. Yours has a chip, and leads to `/me`.
- Under the name, the numbers of supplements, of meals and of days, each with its icon. Meals and days are only there from 1. Screen readers hear « 7 compléments » (`members.supplements`…).

**A visitor** starts with the latest days, whose title becomes the one of the page with `home.latestDaysHint` under it, then the members.

### Public profile and my profile

- The cover or the capsule pattern, the avatar and the username.
- Five tabs, each with its number, and none at 0: « Compléments alimentaires », « Repas », « Séances », « Journées » and « Santé ». They are links to their addresses, in a `nav`. More tabs may come: nothing may assume that there are five. The number of the workouts is the length of their list: a profile does not have it.
- The first card of your own tabs, with a « + », opens the form. The one of the workouts says `workout.addFirst` until the first one. A day needs a meal or a workout first: without any, the tab shows the empty rack, `day.needsTitle` and a button for each.
- Meals and workouts go from the first created to the last, like supplements. Your days follow your order, on your public profile too.
- « Mes aliments » is on the right of the tabs, on « Repas ». « Ranger » is there on « Journées », from 2 days. « Mes exercices » and « Ma progression » are there on « Séances », and « Mes statistiques » on your own « Santé », from the first entry.
- On your own supplements, the cards show your stock. After adding one, a toast offers to add a purchase: it opens the stock tab of the new supplement.
- **« Santé », on yours:** a line says how often you fill in an entry and who reads them, with « Réglages » which leads to `/settings#health`. The first card opens the form. Its words say what is missing: `health.fillFirst`, `health.fillToday` or `health.fillThisWeek`, then `health.catchUpDay` or `health.catchUpWeek`. It goes away once every day that can be filled is.
- **« Santé », on the others:** their entries, when they share them. Otherwise `health.privateTitle`, and nothing says how many there are, or if there are any. A visitor reads `health.membersTitle` on every profile, with « Se connecter » which comes back: the site does not say who shares.
- Health entries go from the newest to the oldest, 12 at a time, then « Voir les fiches plus anciennes » while `total` is larger. The number of the tab is that `total`. It is not there when they are private, and for a visitor.
- An admin can delete the account of someone else, and then goes back to `/` with the toast `profile.accountDeleted`.

### My progress

- The title, one sentence that says that nobody else sees it, and « Ajouter un graphique ».
- Two tabs, each with its number: « Graphiques » and « Historique ». They are links to their addresses, in a `nav`.
- **Charts:** on the right of the tabs, « Ranger » from 2 charts, the period of all the charts that have none of their own, 12 weeks at first, and how many fit on the screen: 1, 2, 4 or 6, and 1, 2 or 3 on a phone. The height of a chart follows the window. Both stay from one visit to the next, on this device. When the last line has a hole, a « + » card fills it.
- Everyone starts with the charts of the pictures: the API creates none, and an empty page offers to add the first one with `chart.addFirstTitle`.
- **History:** the validated workouts from the newest to the oldest, month by month: the day, the name with its records, the sets of each muscle, the strip and the number of sets. Load 14, then « Voir les séances plus anciennes » while `total` is larger. A filter keeps one workout, by its name.
- **Nothing validated yet:** `progress.emptyTitle`, with a button to `/me/workouts`. The tabs stay, without their numbers.

### My health statistics

- The title, one sentence that says that nobody else sees it, and « Ajouter un graphique ».
- « Mes graphiques » and their number, in the place of the tabs, and on their right the same tools as on « Ma progression »: « Ranger », the period and how many fit on the screen. This page remembers its own period and its own number. On a phone, only the tools are there.
- The API creates no chart: an empty page offers to add the first one, `healthChart.addFirstText`.
- **No entry yet:** `healthStats.emptyTitle`, with a button that opens the form of an entry on « Santé ».
- An entry that is added, changed or deleted changes the charts at once.

### Ideas and bugs

980px wide at most.

- The title, a sentence, and one button: « Proposer une idée » or « Signaler un bug », like the open tab.
- Two tabs, « Idées » and « Bugs », each with its number, whatever the filter. They are links to their addresses, in a `nav`. On their right, the order: the most voted first, or the newest.
- A segmented control filters by status: all, the four statuses, then « À moi ». The names follow the tab: « Appliqué » or « Corrigé ». Another tab starts again with all of them, and keeps the order.
- Load 20 posts, then « Voir plus » while `total` is larger. With the same number of votes, the newest comes first.
- After sending a post, its tab opens with every status, and a toast offers to see it: without a vote, it may be far below.
- When a tab is empty, a panel invites to write the first post, without the order and the filters. When only the filter finds nothing, one line says so.

### Edit my profile

| Section | What it does |
|---|---|
| Photos | Changes or removes the avatar and the cover, as soon as the file is chosen. « Retirer » is only there when there is a picture |
| Identity | Changes the username. The e-mail address has a chip, confirmed or not. Once confirmed, it cannot change. Before, « Recevoir un lien » sends one, and « Corriger l'adresse » opens a dialog that asks for the right address and the current password |
| Password | Asks for the current one. The other devices are logged out. « Mot de passe actuel oublié ? » sends a link to the address of the account |
| Preferences | Language and theme, applied at once. One member has a third line: see [Another name for the site](#another-name-for-the-site) |
| Stock reminders | On the site and by e-mail, applied at once. See below |
| Health | How often you fill in an entry, and whether you share them, applied at once. Both are for all the entries, past and future. Turning the sharing off is immediate. Turning it on again asks first when there are entries, and says how many: some were written in private |
| Delete my account | After a confirmation, forgets the session and leads to `/`. The ideas and the bugs stay without a name when they are in progress or done, and go away otherwise |

**Stock reminders:**

- « Sur le site » is `restock_reminders_enabled`: the notification of the bell, always one week before.
- « Par e-mail » needs a confirmed address. Until then its switch cannot be used, and « Recevoir un lien » sends a link, as beside the address.
- Once it is on, the threshold is the same for all the supplements: 30, 60, 80 days, or « Autre », which shows a field from 8 to 365. The three first apply at once, the field with « Enregistrer ».
- The notice under the threshold says what the next morning brings, when `next_email_count` is not 0: `settings.firstEmail` while the calendar has no event yet, `settings.nextEmail` afterwards. The e-mails leave at 8:00 in Paris: before that, it says « Ce matin » instead of « Demain matin ».
- « Calendrier » leads to the page below. When a calendar reads the address, it has a chip and says the day of the next reminder. « Changer l'adresse secrète » asks first, then the former address stops working at once.

### Calendar

What the button of the restock e-mails opens, without logging in, with a bar of its own. The part after `#` is the token of the address: the browser never sends it to the server of the site. The names of the supplements and the day come from the API, for this token only.

| `status` | Title | What it shows |
|---|---|---|
| `not_added`, `file_added` | `calendar.add` | the event, then the three calendars |
| `file_outdated` | `calendar.update` | the same, under a note: the event of the file is on another day, and must be deleted by hand |
| `connected` | `calendar.mine` | the same, under a note that says when a calendar last read the address: `calendar.dayAt` for today and yesterday, then `time.daysAgo` |

- « Apple Calendrier » is a `webcal://` link to `/calendars/:token.ics` of the API: the device offers to subscribe. Both « Outlook » open `https://outlook.live.com/calendar/0/addfromweb` or `https://outlook.office.com/calendar/0/addfromweb` in a new tab, with `url` and `name` (`calendar.name`). They are links, not calls: the site never talks to Apple or to Microsoft.
- After a click, the page says how to finish, and offers to open the calendar again or to pick another one. It asks the API every 5 seconds, and when it comes back to the front: once the calendar has read the address, it says so by itself.
- « Ça ne marche pas ? » shows the address to copy, and the file of this event alone, `/calendars/:token/event.ics`. The API notes the day of the file that was downloaded.
- The address of someone who has just changed it is not found: the page leads to `/settings#reminders`. So does an address without a token.

## 6. Rules

### Ideas and bugs

| Status | French | English | Votes | Its author | An admin |
|---|---|---|---|---|---|
| `pending` | En attente | Pending | open | edits and deletes it | changes its status, deletes it |
| `in_progress` | En cours | In progress | open | nothing more | the same |
| `done` | Appliqué, or Corrigé for a bug | Done, or Fixed | closed | nothing more | the same |
| `declined` | Abandonné | Declined | closed | deletes it | the same, and says why |

- One vote for each member and each post, never for your own.
- Nobody can comment or answer.
- These rules only decide what the site shows. The API checks them again.

### Workouts and days

- **A workout is a programme.** What was done is a validated workout, which is something else. It belongs to one member, and several of their days can hold it.
- Everyone can see a workout, visitors included, like a meal. Only its owner can change it. An admin can delete it.
- A bi-set and a superset work the same way. The first one is for two exercises of the same muscle, the second one for opposite muscles: the site cannot check it, and only says it.
- Deleting a workout does not delete its days, and does not change their kind. They ask for another one.
- Weights are in kilograms, with the comma or the point of the language: « 42,5 kg ». A rest is « 45 s », « 1 min » or « 1 min 30 ».

### Exercises and charts

- **An exercise belongs to one member,** and has one main muscle, or none. The 13 names are in `muscle`, in the order to show them. Its performances are only for its owner: neither the members, nor the visitors, nor an admin can see them.
- **The muscle is suggested from the name,** without its case and its accents, by the first line that matches. The member keeps the last word.

| Words | Muscle |
|---|---|
| mollet, calf, calves | `calves` |
| leg curl, ischio, roumain, romanian, hamstring, good morning | `hamstrings` |
| hip thrust, swing, fente, lunge, fessier, glute, pont | `glutes` |
| militaire, epaule, lateral, frontal, shoulder, face pull, oiseau, overhead, arnold | `shoulders` |
| squat, leg extension, presse, leg press, quadri | `quads` |
| triceps, dips sur banc, barre au front, skull | `triceps` |
| avant bras, poignet, wrist, forearm | `forearms` |
| curl, biceps | `biceps` |
| shrug, trapeze | `traps` |
| gainage, crunch, abdo, releve, plank, sit up | `abs` |
| traction, rowing, tirage, pull up, pulldown, souleve de terre, deadlift, pullover | `back` |
| couche, bench, pompe, push up, ecarte, pec, dips, incline, decline, fly | `chest` |

- **The volume is a number of sets,** by muscle and by week. Adding up kilos says nothing.
- **A weight is only compared with the same method:** 100 kg as a top set and 80 kg as back-off sets are two curves. A curve that covers a whole exercise follows its heaviest method, and says which one.
- **The name of a chart** without one: « Développé couché : charge la plus lourde ». Two choices are joined, and more are counted: `chart.nameOfMore`, `chart.exerciseCount` or `chart.muscleCount`. The week by muscle is `chart.nameOfWeek`.
- **The name of a curve** is its method when the chart has one exercise, « Développé couché, top set » when it has several, or its exercise, its muscle or its workout.
- **Two exercises can have the same name:** one that was deleted keeps its name, its muscle and its history, and the one created again for another muscle starts from nothing. Where both can be read, among the charts of the page, or in the form of one and its search, the muscle follows the name: « Tirage (Dos) » and « Tirage (Biceps) » (`exercise.withMuscle`).
- A value is « 62,5 kg », « 12 séries », « 66 % », and « +8 % (62,5 kg) » for a change. The heaviest weight also gives its repetitions: « 62,5 kg × 4 ».

### Health entries

- **Nothing on the site shows a private entry,** not even its number, and an admin has no more rights than the others on the entries of someone else. The API checks it all: the site only shows what it answers.
- The sharing is one setting for all the entries. No entry has its own.
- **The charts are for their owner only,** whatever the sharing says, and an admin does not see them either. The sharing is about the entries, with their weight.
- **A point of a chart** is the answer of an entry, or the average of the days of its week or of its month. An entry of a whole week is on its Monday, and counts for seven days.
- **The name of a chart** without one is what it compares: « Poids », « Stress et fatigue », « Qualité du sommeil, digestion et 3 autres ».
- A new frequency applies at once. The old entries stay as they are, and both kinds are in the same list.
- « Aujourd'hui », and what can be filled in, come from the API and not from the clock of the browser.

| | French | English |
|---|---|---|
| Hours of sleep | « 7 h 20 », « 7 h 05 », « 7 h », « 45 min » | « 7 h 20 min », « 7 h », « 45 min » |
| A day | « Mercredi 23 décembre » | « Wednesday, December 23 » |
| A week, from Monday to Sunday | « Semaine du 7 au 13 décembre », « Semaine du 30 novembre au 6 décembre » | « Week of December 7 to 13 », « Week of November 30 to December 6 » |
| Of another year | the year at the end | the same |

### Dose in words

| Per day | Days | On a card | In the sheet and the form |
|---|---|---|---|
| 1 | all of them | 1 fois par jour | 1 fois par jour, tous les jours |
| 2 | all of them | 2 fois par jour | 2 fois par jour, tous les jours |
| 1 | all but one | Sauf le dimanche | 1 fois par jour, tous les jours sauf le dimanche |
| 2 | three or more in a row | 2 fois par jour, du lun. au ven. | 2 fois par jour, du lundi au vendredi |
| 1 | the others | Lun., mar., jeu., ven. | 1 fois par jour, les lundi, mardi, jeudi et vendredi |

On a card, what does not fit after « 2 fois par jour, » goes to the next line in one piece.

Above it, the amount and its unit: « 2 gélules », « 1 goutte », « 5 g ». In English, 1 and 2 times a day are « once a day » and « twice a day » (`dose.twiceADay`).

### Stock

The API computes everything: never compute a stock in the browser. `days` is `runs_out_on` minus today, in the time zone `Europe/Paris`.

| Level | When | On the card | In the sheet |
|---|---|---|---|
| none | `runs_out_on` is `null` | « Aucun achat noté », « Noter un achat » in `accent-foreground` | the sentence `stock.first` instead of the tiles |
| out | `days` ≤ 0 | « Reste 0 gélule », « Épuisé » on `bg-danger` | second tile on `bg-danger`: `stock.outFor`, or `stock.outToday` at 0 |
| low | from 1 to 7 | « Reste 10 gouttes », « Fin dans 5 jours » on `bg-warning` | second tile on `bg-warning`: « dans 5 jours » |
| ok | more than 7 | « Reste 50 gélules », « Fin le 18 janv. » in `muted-foreground` | both tiles on `bg-muted`: « dans 25 jours » |

### Numbers and dates

- Use `Intl` with `fr-FR` and `en-US`. A dose keeps its decimals. What is left has none from 10 up, and one below.
- French is singular below 2, English at exactly 1. i18next follows this by itself with `_one` and `_other`.
- On a card, a date is short: « 18 janv. », « Jan 18 ». Add the year when it is more than 11 months away.
- In the sheet, a run-out date is long, with its year only when it is not the current one. A purchase always has its year.
- A notification from today says « aujourd'hui », then « hier » (`time.yesterday`), then « il y a 3 j » up to 13 days, then its short date.
- `purchased_on` and `runs_out_on` are days, without a time. `new Date("2026-12-24")` is midnight in London, and shows the day before in America: build them from their three numbers.

### Nutrition

- **Food:** `value × quantity ÷ 100`.
- **Food that is counted:** `pieces × weight of a piece` is the quantity, rounded to 3 decimals. The API keeps the quantity and the pieces, and computes the values from the quantity.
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

### Finding a food

The API searches. Its rule, for its tests and for the texts:

- every word typed must start a word of the name, whatever the accents and the case. « œ » is read « oe »;
- a word of 5 letters or more that ends in « s » or « x » also finds its singular: « haricots » finds « Haricot vert, cuit »;
- your own foods come first, then the names that start with the first word, then the shortest ones.

`prototype.html` works this way, with 71 foods.

### Times and ages

- A time is « 08:00 » in French and « 8:00 AM » in English. It belongs to no date and to no time zone.
- « Prochain » compares it with the clock of the browser. After the last meal, nothing is next.
- An age follows the rule of the notifications: « aujourd'hui », « hier », then « il y a 3 j » up to 13 days, then the short date.

## 7. API

Its routes are described at <http://localhost:8000/docs> once `docker compose up` runs in the repository of the backend. Generate the types from there: `openapi-typescript http://localhost:8000/openapi.json -o src/api/schema.d.ts`.

The site always calls `/api/v1/…` on its own address. In development, the Vite proxy sends it to `http://localhost:8000`. On the cluster, the ingress does the same. The image of the front end therefore has no address inside, and the same one serves `dev` and `prod`.

`demo.json` has examples of each shape. `health_frequency` (`daily` or `weekly`) and `health_shared` are only in my profile. An idea or a bug is a post:

| Shape | Fields |
|---|---|
| Nutrition | `energy_kcal`, `carbs`, `protein`, `fiber` (or `null`), `fat`. For 100 g or 100 ml of a food, and for one unit of a supplement as section 6 says |
| Food | `id`, `owner_id` (`null` in the catalogue), `name`, `name_en`, `unit`, `piece_weight` (what one weighs, or `null`), `nutrition` |
| Meal | `id`, `owner_id`, `name`, `description`, `foods` (each with `quantity`, always in the unit of the food, `pieces`, or `null` when it is weighed, and `food`), `supplements` (each with `quantity` and `supplement`: `id`, `name`, `image_url`, `dose_unit`, `nutrition`), `totals` |
| Diet day | `id`, `owner_id`, `name`, `description`, `created_at`, `kind` (`diet`, `diet_and_training` or `training`), `meals` (each with `time` as `"08:00"` and `meal`), `workout` (`null` for a `diet` day, otherwise `time` and `workout`, which is `null` once it is deleted), `totals` |
| Workout | `id`, `owner_id`, `name`, `description`, `tasks`, each with `method` (`classic`, `top_set`, `drop_set`, `bi_set`, `superset` or `circuit`), `rounds`, `rest_seconds` and `exercises`, each with `exercise_id`, `name`, `muscle` and `sets`, each with `weight_kg` (`null` at bodyweight), `reps`, `reps_max` (the end of a range, or `null`) and `rest_seconds` |
| Bi-set, superset, circuit | `rounds` and `rest_seconds` are on the task, and each exercise has one set, without a rest. For the other methods they are `null`, there is one exercise, and each set has its rest. The first set of a top set is the heavy one |
| Exercise in my list | `id`, `name`, `muscle`, `workouts` (their names), `times_done`, `last_done_on`, `best_set` |
| Validated workout | `id`, `workout_id` (`null` once it is deleted), `workout_name`, `done_on`, `set_count`, `muscles`, `improved_exercises`, `records`, `tasks`, each with `method` and `exercises`, each with its `sets` and `previous`, what was done the last time |
| Chart | `id`, `name`, its settings, `exercises`, and `data`: the numbers to draw, with `split`, `form`, `by` and `period` once they are settled, `curves` (6 at most) with one series for each indicator, or `week` |
| Totals | the five values, not rounded, and `has_unknown_fiber` |
| Supplement | the fields of its form, its stock, and `nutrition`, or `null` |
| Post | `id`, `author` (`id`, `username` and `avatar_url`, or `null` once the account is deleted), `category`, `title`, `description`, `status`, `decline_reason`, `votes_count`, `voted`, `created_at` |
| Health entry | `id`, `owner_id`, `period` (`day` or `week`), `starts_on` (the day, or the Monday of the week), `sleep_minutes`, `sleep_quality`, `digestion_quality`, `stress_level`, `pain_level`, `fatigue_level`, `has_soreness`, `soreness_areas`, `notes`. `null` when there is no answer |
| Restock e-mails | `enabled`, `threshold_days`, `language`, `next_email_count` (what the e-mail of the next morning will list, or 0), `calendar` (`null` until they are turned on for the first time) |
| Calendar | `status` (`not_added`, `connected`, `file_added` or `file_outdated`), `read_at`, `file_day`, `event` (`day` and the names of the `supplements`, or `null`), then `token` in my settings, or `language` for its page |
| User in a list, public profile, my profile | among others, `supplements_count`, `meals_count` and `diet_days_count` |

### Session

1. `register`, `login` and `PUT /users/me/password` answer with an `access_token`, valid 15 minutes, and a `refresh_token`, valid 30 days and **only once**.
2. Keep both in `localStorage`, so that the tabs share them.
3. When a request gets a 401 with the code `invalid_access_token`, renew the tokens inside `navigator.locks.request("wdawt-refresh", …)`. Once inside, read the stored tokens again: if they have changed, another tab has just renewed them, so use those. Otherwise call `POST /auth/refresh` and store the answer. Then send the first request again, once.
4. If the renewal itself gets a 401, forget the session and go to `/login?next=…` with `auth.sessionExpired`. After a network error, keep the session.
5. To log out, call `POST /auth/logout` with the refresh token, then forget the session and the cache of TanStack Query, even if the call fails. The other tabs follow, thanks to the `storage` event.

### Images

Send the file itself as the body of the `PUT`, with its own `Content-Type`: not a form. Check its type and its 5 MB before sending it. The answer gives its address, which is new each time.

To add a supplement with a photo, create it first, then send the photo. If the photo fails, the supplement stays, with the toast `supplement.photoFailed`.

`image_source` says where the image of a supplement comes from: `photo` when its owner sent it, `chosen` when they picked one of the site, and then `default_image` names it, or `automatic`. A photo and a choice never live together: each one takes the place of the other. `DELETE /supplements/:id/image` removes both.

### Errors

The body is always `{"code": "…", "message": "…"}`. Show `errors.<code>`, never `message`, which is in English for developers.

| Code | Where |
|---|---|
| `wrong_credentials` | under the password of the login form |
| `username_taken`, `invalid_username` | under the username |
| `email_taken`, `invalid_email` | under the e-mail address |
| `email_quota_reached` | above the button of the forgotten password. Elsewhere, toast |
| `too_many_links` | toast |
| `email_verified` | toast, then refresh |
| `email_not_verified` | toast, then refresh |
| `invalid_threshold` | under the threshold |
| `invalid_link` | the page of the link says that it no longer works |
| `feedback_locked` | in the form of a post (section 4). Elsewhere, toast, then refresh |
| `empty_health_entry` | under the notes of the form of a health entry |
| `health_period_closed`, `health_entry_exists` | in the same place, and the days are asked again: midnight has passed, or another tab has filled it in |
| `health_private` | the tab says that the entries are private |
| `votes_closed` | toast, then refresh |
| `invalid_password` | under the new password |
| `wrong_password` | under the current password |
| `invalid_dose`, `invalid_purchase_url` | under the field |
| `dose_unit_in_use` | under the unit. A purchase or a meal causes it |
| `invalid_quantity`, `future_purchase` | under the purchase form |
| `invalid_nutrition` | under the values of a food or of a supplement |
| `food_unit_in_use` | under the values of a food |
| `empty_meal` | under the supplements of the meal form. So is `invalid_quantity` there, with `errors.invalid_amount` |
| `empty_day`, `repeated_meal` | under the meals of the day form |
| `missing_workout` | under the workout of the day form |
| `empty_workout`, `invalid_task` | under the tasks of the workout form |
| `empty_workout_log`, `future_workout` | under the tasks and under the day of the form that validates a workout |
| `exercise_exists`, `exercise_in_use` | toast, then refresh: another tab has changed the list |
| `nothing_to_draw` | under the muscles and the exercises of the form of a chart |
| `invalid_image`, `image_too_large` | under the photo |
| `invalid_input`, `validation_error` | toast |
| `forbidden`, `not_found` | toast, then refresh |
| any other code | toast with `errors.unknown` |
| no answer at all | toast with `errors.network` |

Check the same rules in the browser first, when the form is sent, to answer without waiting. Its texts are more precise: `errors.nutrition_incomplete`, `errors.nutrition_all_or_none`, `errors.energy_too_high`, `errors.nutrient_out_of_range`, `errors.invalid_amount`, `errors.time_missing`, `errors.title_missing`, `errors.idea_missing`, `errors.bug_missing`, `errors.sleep_too_long`, `errors.workout_time_missing`, `errors.exercise_missing`, `errors.exercises_missing`, `errors.reps_missing`, `errors.invalid_reps`, `errors.invalid_goal`, `errors.too_many_reps`, `errors.invalid_weight` and `errors.invalid_rest`.

### Who calls what

| Action | Request | Then refresh |
|---|---|---|
| Home | `GET /users/me/diet-days`, `GET /users/me/supplements`, `GET /users/me/health-periods`, `GET /users/me/health-entries?limit=12` for their number, `GET /users/me/workouts` without a day, to know what to propose first, and `GET /diet-days?limit=3&exclude_owner_id=:id`, where each day also has its `owner` | |
| Members | `GET /users?limit=48&offset=…` | |
| Public profile | `GET /users/:id`, the list of its open tab: `GET /users/:id/supplements`, `/meals` or `/diet-days`, and `GET /users/:id/workouts` for its number | |
| My profile | `GET /users/me`, `GET /users/me/supplements`, `/meals` or `/diet-days`, and `GET /users/me/workouts` for its number | |
| Images of the site | `GET /default-images`, once. While a name is typed, `GET /default-images/automatic?name=…&dose_unit=…` | |
| Add a supplement | `POST /supplements`, with `default_image` when one was chosen, then `PUT /supplements/:id/image` for a photo | my supplements, my profile |
| Edit it | `PATCH /supplements/:id` with only what changed, `null` to clear a field. `PUT` on its image for a photo, `DELETE` to go back to the automatic one | my supplements, my meals, my days |
| Delete it | `DELETE /supplements/:id` | the supplements shown, notifications, my meals, my days, my profile |
| Its purchases | `GET /supplements/:id/restocks` | |
| Add or delete one | `POST /supplements/:id/restocks`, `DELETE /restocks/:id` | its purchases, my supplements |
| Find a food | `GET /foods?search=…&limit=10`, logged in. Show the first 5 that are not in the meal | |
| My foods | `GET /users/me/foods`, `POST /foods`, `PATCH` or `DELETE` on `/foods/:id` | my foods, my meals, my days |
| Create, edit or delete a meal | `POST /meals`, `PATCH` or `DELETE` on `/meals/:id`. `foods` and `supplements` are sent whole, with `food_id` or `supplement_id` and `quantity`, and `pieces` for a food that is counted | my meals, my days, my profile |
| Create, edit or delete a workout | `POST /workouts`, `PATCH` or `DELETE` on `/workouts/:id`. `tasks` is sent whole, each exercise by its name, with its `muscle` when it is a new one | my workouts, my days, the latest days, my exercises |
| My exercises | `GET /users/me/exercises` | |
| Create, rename, merge or delete one | `POST /exercises`, `PATCH` or `DELETE` on `/exercises/:id`, `POST /exercises/:id/merge` | my exercises, my workouts, my days, my validated workouts, my charts |
| Their muscles | `PUT /users/me/exercises/muscles`, with one or several | my exercises, my workouts, my days, my validated workouts, my charts |
| What to start from when validating | `GET /workouts/:id/last-performances`, or `GET /workout-logs/:id/last-performances` to edit, with `until` for another day | |
| My validated workouts | `GET /users/me/workout-logs?limit=14&offset=…`, with `workout_name` for a filter, or `workout_id&limit=1` for the last one of a workout | |
| Validate, edit or delete one | `POST /workouts/:id/logs`, `PATCH` or `DELETE` on `/workout-logs/:id`. `tasks` is sent whole | my validated workouts, my exercises, my charts |
| Open one that is not in the list | `GET /workout-logs/:id` | |
| My charts | `GET /users/me/charts?period=…`: one request for the whole page | |
| Draw what is typed, or another week | `POST /users/me/charts/preview?period=…&week=…` with the settings | |
| Add, edit, delete or reorder them | `POST /charts`, `PATCH` or `DELETE` on `/charts/:id`, `PUT /users/me/charts/order` | my charts |
| Create, edit or delete a day | `POST /diet-days`, `PATCH` or `DELETE` on `/diet-days/:id`, with `kind`. `meals` is sent whole, with `time` and `meal_id`, and `[]` when the kind has none. `workout` has `time` and `workout_id`, or is `null` | my days, my profile, the latest days |
| Reorder my days | `PUT /users/me/diet-days/order`, with all their identifiers | my days |
| Notifications | `GET /notifications?limit=20&offset=…` | |
| Mark as read, delete | `PATCH /notifications/:id/read`, `DELETE /notifications/:id` | notifications |
| Username, reminders | `PATCH /users/me` | my profile, members |
| Avatar, cover | `PUT` or `DELETE` on `/users/me/avatar` and `/users/me/background` | my profile, members |
| Password | `PUT /users/me/password` | store the new tokens |
| Delete my account | `DELETE /users/me` | |
| Forgotten password | `POST /auth/forgotten-password`, then `POST /auth/reset-password` with the token of the link | forget the session |
| Confirm my address | `POST /auth/verify-email` with the token of the link | my profile |
| Receive a link to confirm it | `POST /users/me/email-verification` | |
| Correct it | `PUT /users/me/email` with `email` and `current_password`. When `link_sent` is `false`, the address has changed but no link left: say `common.saved` | my profile |
| Ideas and bugs | `GET /feedback?category=…&sort=…&limit=20&offset=…`, with `status` or `mine` for a filter. `ideas_count` and `bugs_count` are the numbers of the tabs | |
| Open one that is not in the list | `GET /feedback/:id` | |
| Send, edit or delete one | `POST /feedback`, `PATCH` or `DELETE` on `/feedback/:id` | the ideas and the bugs |
| Vote, take it back | `PUT` or `DELETE` on `/feedback/:id/vote`, which answers with the post | only this post |
| Its status, as an admin | `PUT /feedback/:id/status`, with `decline_reason` only when it is `declined` | the ideas and the bugs |
| My health entries, and their number | `GET /users/me/health-entries?limit=12&offset=…` | |
| Those of someone else | `GET /users/:id/health-entries?limit=12&offset=…`, logged in. A 403 with `health_private` when they are private | |
| Open one that is not in the list | `GET /health-entries/:id`. A private one answers like an unknown one | |
| What I can fill in | `GET /users/me/health-periods`, from the newest to the oldest, each with its entry or `null` | |
| Fill in, edit or delete one | `POST /health-entries`, `PATCH` with only what changed or `DELETE` on `/health-entries/:id` | my health entries, what I can fill in, my health charts |
| The charts of my entries | `GET /users/me/health-charts?period=…`: one request for the whole page | |
| Draw what is typed | `POST /users/me/health-charts/preview?period=…` with the settings | |
| Add, edit, delete or reorder them | `POST /health-charts`, `PATCH` or `DELETE` on `/health-charts/:id`, `PUT /users/me/health-charts/order` | my health charts |
| How often, and the sharing | `PATCH /users/me` with `health_frequency` or `health_shared` | my profile, what I can fill in |
| Restock e-mails | `GET /users/me/restock-emails`, `PATCH` with only what changes, which answers with all of them. `language` goes with `enabled` when it becomes `true` | |
| Change the address of my calendar | `POST /users/me/restock-emails/calendar-token`, which answers like the settings | |
| The page of the calendar | `GET /calendars/:token`, without logging in | |
| Language of the site, logged in | `PATCH /users/me/restock-emails` with `language`, without a word if it fails | |
| Delete a user, as an admin | `DELETE /users/:id` | members |

When the unit of a supplement changes, send its `nutrition` again: the values were for the former unit.

The names in the questions (« Ce repas est dans… ») come from the lists already on the page.

Every request that sends an e-mail (`register`, `forgotten-password`, `reset-password`, `email-verification` and `PUT /users/me/email`) also takes `language`: the one of the site. The restock e-mails and the event of the calendar leave without a click: they are in the last language that was chosen on the site.

An admin is a user whose `roles` contain `admin`. The API checks it again anyway.

## 8. States without a picture

- **Loading:** a `Skeleton` with the shape of what is coming, such as cards in the same grid. The buttons that wait are disabled, with a `Spinner`, and keep their width. While a search waits, the results of the previous one stay. Send it 200 ms after the last letter.
- **A page that fails:** `errors.network` or `errors.unknown`, with a « Réessayer » button.
- **A profile that does not exist:** `profile.notFound…`, for a 404 and also for a 422, which the API answers when the identifier is not a UUID.
- **An empty tab on a public profile:** `profile.noSupplements`, `profile.noMeals`, `profile.noWorkouts` or `profile.noDays`.
- **An unknown address:** `notFound…`, with a button to `/`.
- **Long texts:** a username is cut with an ellipsis on a card and wraps on a profile. The name of a supplement always wraps.
- **A part of the home page that fails:** its error and « Réessayer » in its place. The other parts stay. A search that fails says `errors.network` instead of its results, and still offers to create a food.
- **The images of the site that cannot load:** their error and « Réessayer » in their place. The search stays.
- **An automatic image that cannot load:** its place stays empty, on `bg-muted`. The form can be sent all the same.
- **A single day:** no choice of days and no « Modifier » on the home page.
- **Meals or workouts but no day:** the only button of `home-first-light` is « Créer une journée ».
- **A day form without any meal or any workout:** the part that has nothing to propose says `day.noMealYet`, or only has « Créer une séance ».
- **Nothing to buy again:** « À racheter » is not there. « Santé » always is: the first panel never takes the whole width.
- **No day from anyone:** the section is not there. For a visitor, `members.title` becomes the title of the page.
- **No meal yet:** « Mes aliments » is there as soon as you have a food of your own or a meal. Without any food of your own, it says `food.listEmpty`.
- **A meal that lost everything it had:** its name and `meal.empty`. **A day that lost its meals:** `day.noMeals` and empty racks.
- **An address to something deleted:** the tab opens alone.
- **A food used by a meal:** « 100 g » and « 100 ml » are disabled, with `form.unitLockedByMeals`.
- **A wrong amount:** the field turns red, and `errors.invalid_amount` appears under the list.
- **An admin who deletes someone's day:** `day.deleteAdmin`, whatever its kind.
- **A workout that nobody uses:** no line about the days, and `workout.deleteUnused`.
- **Leaving a form** in which something was typed asks for a confirmation. It counts for the food, for the task and for the workout of a day too, and for the reason that an admin types.
- **An address to a post that does not exist any more,** or to the form of one that can no longer change: the list opens alone.
- **A post of the other tab:** its address opens it anyway.
- **An address to a health entry that does not exist, or that is private:** the tab opens alone, without saying which.
- **A member who shares, without any entry:** `profile.noHealth`.
- **Every day that can be filled in is:** the first card of the tab is not there, and `?add` opens the entry of today.
- **The restock e-mails that fail to load:** their error and « Réessayer » in the place of « Par e-mail ». « Sur le site » stays.
- **A reminder whose day is past:** nothing was bought since. `calendar.lastReminder` in the settings, instead of `calendar.nextReminder`.
- **A calendar without a reminder:** there is nothing to buy, or the first e-mail has not left yet. `calendar.noReminder` in the settings when it is connected, `calendar.empty` on its page.
- **A file that is outdated:** the settings say `calendar.fileOnly`, as for the right one. On the page, without anything to buy, the note is only there until the day of the file is past.
- **A name of exercise that another workout already has:** the API keeps the one of the list, with its accents.
- **An address to a validated workout or to a chart that does not exist,** or that belongs to someone else: the page opens alone.
- **The workout that is validated has no tasks any more,** or was deleted in another tab: `errors.not_found`.
- **A chart that cannot load:** the page says so, with « Réessayer ». In the form, the last drawing stays, and the error takes its place under it.
- **50 charts:** the API refuses another one with `invalid_input`. The workouts and the health entries each have their own 50.
- **No reminder:** « Ça ne marche pas ? » only shows the address. There is no event to put in a file.
- **A calendar that cannot load:** its error and « Réessayer », under the bar of the page.
- **A link asked too often:** `errors.too_many_links`. The band stays as it is.

### Demo mode

`npm run demo` starts the site without a backend, to compare it with the pictures. MSW answers with `design/demo.json`, keeps the changes in memory until the page is reloaded, and serves `design/images` as `/demo`. Camille is logged in, and today is always December 24, 2026. None of it goes into the production build.

`demo.json` holds real answers of the API: `me`, `users`, `mySupplements`, `myFoods`, `foodSearch`, `latestDietDays` and `notifications`, then `profiles`, `supplements`, `meals`, `workouts` and `dietDays` for each user, `exercises`, `workoutLogs`, `lastPerformances`, `charts`, `chartPreviews`, `healthCharts` and `healthChartPreviews` of Camille, `defaultImages`, which only has 23 of them, `restocks` for each supplement, `feedback` for each category, and `healthEntries` for each user, or `null` when they are private.

## 9. Order of work

One lot is one pull request. A lot is finished when its screens match their pictures, its tests pass, and it works in both languages, both themes and both sizes.

v0.1:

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

v0.2.0, Full Diet, whose lots all come in one pull request:

| Lot | Content | Pictures |
|---|---|---|
| 1. Profiles | Colours, texts, rules of the nutrition, tabs and addresses, cards and sheets of meals and days, deletion by an admin | `my-profile-*` but not `my-profile-english-*`, `public-profile-*`, `public-meals-*`, `public-days-*`, `my-meals-*`, `my-days-*`, `meal-mine-*`, `meal-public-*`, `day-mine-*`, `day-public-*`, `supplement-stock-*`, `supplement-added-toast-*` |
| 2. Home | My day, latest days, members, profile menu, texts of the login pages and of the settings | `home-*`, `profile-menu-*`, `notifications-*`, `my-profile-english-*`, `login-*`, `register-*`, `settings-*`, `account-delete-*` |
| 3. Supplements | Nutrition in the sheet and the form, locked unit, deletion | `supplement-mine-*`, `supplement-nutrition-*`, `supplement-public-*`, `supplement-add-*`, `supplement-edit-*`, `supplement-delete-*` |
| 4. Meals | Form, search, foods, duplicate, delete | `meal-search-*`, `meal-errors-*`, `meal-edit-*`, `meal-delete-*`, `meal-added-toast-*`, `food-*`, `foods-*` |
| 5. Days | Form, duplicate, delete, reorder | `day-errors-*`, `day-edit-*`, `day-delete-*`, `days-reorder-*` |

v0.3.0, whose lots all come in one pull request:

| Lot | Content | Pictures |
|---|---|---|
| 1. Password and address | Forgotten password, links of the e-mails, band, settings | `forgotten-password-*`, `reset-password-*`, `confirm-email-*`, `email-fix-*`, `home-unconfirmed-*`, `settings-*`, `login-*`, `register-*` |
| 2. Ideas and bugs | Page, votes, sheet, form, statuses, profile menu, texts of the account deletion | `feedback-*`, `post-*`, `profile-menu-*`, `my-profile-english-*`, `account-delete-*` |

v0.4.0, whose lots all come in one pull request:

| Lot | Content | Pictures |
|---|---|---|
| 1. Settings | How often, sharing, text of the account deletion | `settings-*`, `health-share-*`, `account-delete-*`, `public-profile-admin-*` |
| 2. Health entries | Tab of a profile, cards, sheet, form, deletion, private entries, visitors | `my-health-*`, `public-health-*`, `health-*`, and every picture of a profile, which has one more tab |
| 3. Home | Entry of today or of this week, « Créer », profile menu | `home-*`, `notifications-dark`, `profile-menu-*` |

v0.5.0, whose lots all come in one pull request:

| Lot | Content | Pictures |
|---|---|---|
| 1. Workouts | Tab of a profile, cards, sheet, form, tasks, deletion | `my-workouts-*`, `public-workouts-*`, `workout-*`, `task-*`, and every picture of a profile, which has one more tab |
| 2. Days | Kinds, workout of a day, cards, sheet, form | `my-days-*`, `public-days-*`, `day-*`, `days-reorder-*`, `meal-delete-*` |
| 3. Home | Workout of my day, « Créer », profile menu, text of the account deletion | `home-*`, `notifications-dark`, `profile-menu-*`, `settings-*` |

v0.6.0, whose lots all come in one pull request:

| Lot | Content | Pictures |
|---|---|---|
| 1. Settings | Reminders in their own section, e-mails, threshold, calendar, its address | `settings-*`, `calendar-address-*` |
| 2. Calendar | Page without logging in, Apple, Outlook, address, file | `calendar-*` but not `calendar-address-*` |

v0.7.0, whose lots all come in one pull request:

| Lot | Content | Pictures |
|---|---|---|
| 1. Way back | Arrow of every page, windows one above another, profile menu | `back-*`, `profile-menu-*`, and every picture of a page that has the arrow |
| 2. Exercises | List, muscles, merging, suggestions while typing, ranges | `exercises-*`, `exercise-*`, `task-*`, and every picture that shows a range |
| 3. Validated workouts | Form, sheet, records, history, workout of the day on the home page | `workout-validate-*`, `workout-mine-*`, `log-*`, `history-*`, `home-*` |
| 4. Charts | Page, cards, templates, form, order | `progress-*`, `chart-*`, `charts-reorder-*` |

v0.7.2, whose lots all come in one pull request:

| Lot | Content | Pictures |
|---|---|---|
| 1. Foods in pieces | Lines of the meal form, sheet of a meal, weight of a piece of your own foods | `meal-pieces-*`, `meal-edit-*`, `food-add-*` |
| 2. Exercises with the same name | Muscle after the name in the charts, text of the deletion | none |
| 3. Another name for the site | Option of one member, navigation bar | none |

v0.8.0, whose lots all come in one pull request:

| Lot | Content | Pictures |
|---|---|---|
| 1. Weekdays | Week rack, form, cards and sheet of a supplement | `supplement-*`, and every picture that shows a dose |
| 2. Weight | Form, sheet and cards of a health entry | `my-health-*`, `public-health-*`, `health-*`, `home-*` |
| 3. Health statistics | Page, cards, templates, form | `health-stats-*`, `health-chart-*`, and every picture of my own « Santé », which has a link to them |

v0.9.0, in one pull request:

| Lot | Content | Pictures |
|---|---|---|
| 1. Image of a supplement | Form, images of the site, automatic image | `supplement-add-*`, `supplement-edit-*`, `supplement-images-*` |

`prototype.html` still shows v0.7: the lots of v0.8.0 and v0.9.0 are only in `screens/` and in `html/`.

The names also stand for their `mobile-` versions.

**Not in this version:** search among the members, a page for `POST /admin/jobs/restock-reminders` and `POST /admin/jobs/restock-emails`, which an admin can call from the documentation of the API, a dated log of what was really eaten, calorie goals, a day planned for each weekday, copying the meal of someone else, a photo of a meal, barcodes and brands, a shared list of exercises, several muscles for one exercise, the older versions of a workout, a threshold for each supplement, and Google Calendar. Comments under an idea or a bug, and a visibility for each health entry, are left out on purpose.

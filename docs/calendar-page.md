# What does the calendar show?

## Month on a computer

The month view of the calendar (`/calendrier`, Calendar mockup) shows the month of `?jour=`, or
the current one on the clock of the user: its title, « Décembre 2026 », the arrows of the previous
and next months around « Aujourd’hui », the switch to the week view, which keeps the day
(`?vue=semaine&jour=2026-12-03`), and « Nouvelle publication » for admins and editors. Under them come one filter per network, then the grid from Monday to Sunday,
in whole weeks, with the counters and « À venir » on its right. When the page has no room for the
760 px of the grid beside the 320 px of the summary, the summary goes under the grid, which
scrolls sideways on a narrower screen and takes the focus to scroll by keyboard.

- **Reading**: one `GET /calendar` per month ([Calendar](post-routes.md#calendar)). The month on screen stays,
  its grid busy (`aria-busy`), while the next one loads. A failed read opens the server error page.
- **Grid**: the days of the weeks around the month show on the muted surface, without their
  posts. Today shows its number on the accent color, even in those weeks, and is the current date
  (`aria-current="date"`) for screen readers, which read each day in full, « jeudi 3 décembre ».
  Each post shows its time, its state, its title or the start of its text, and its networks once
  each, in the order of its accounts; it opens the week of its day, where it shows in detail
  (`?vue=semaine&jour=2026-12-10&publication=<id>`).
- **States**: published, scheduled, draft and failed: `CalendarEvent` and `StatusPill` of the kit
  learn « Échec », on `dangerTint`. A post to review shows as scheduled, as « Nouvelles
  suspensions » in the mockup, and a post sent back by a review as a draft.
- **Filters**: every network shows when the page opens. A filter hides its network without asking
  the API again: each post loses its badge, and a post whose networks are all hidden leaves the
  grid, the counters and « À venir ». A post without an account stays.
- **Counters and « À venir »**: « Programmées », « Brouillons » and « Publiées » count the posts of
  the month that the filters leave, a failed post in none of them. « À venir » lists the first six
  posts from today on that are still to go out, neither published nor failed, with their weekday,
  their time and their networks, « 12 h 00 · LinkedIn », or « Rien de prévu d’ici la fin du
  mois. ».

## Month on a tablet

On a tablet, from 768 to 1199 px, the month view follows the TabletCalendar mockup instead. Its
tree differs from that of a desktop, so the page reads the width with `useMediaQuery` rather than
hiding parts with CSS.

- **Header**: the title, the arrows of the months and « Nouvelle publication », without
  « Planification », « Aujourd’hui » nor the switch to the week view (`CalendarHeader`,
  `isCompact`).
- **Month** (`TabletMonth`): each day of the month is a button, pressed when chosen, with its number
  and the short form of its posts; its name says the day in full, then each post with its time, its
  state and its title, « jeudi 3 décembre 12:00 · Programmée Portrait de verrier ». The days of the weeks
  around the month cannot be chosen and are hidden from screen readers. Choosing a day writes it
  in `?jour=` in place of the day before in the history.
- **Day chosen** (`DayPanel`): under the month, « Aujourd’hui, jeudi 3 décembre » or « Samedi 5
  décembre », then each post of the day, a link to its week, with its time, its title, its state
  and its networks, « Programmée · LinkedIn »; « Rien de prévu ce jour-là. » without any. The day
  chosen is that of `?jour=`, or today. « Déplacer » sits on each post that the user may move,
  beside its link ([Moving a post](calendar-moves.md#moving-a-post-from-the-calendar)).
- No network filter, counters nor « À venir »: the page shows every post of the month, whatever
  the filters chosen on a wider screen.

## Phone

On a phone, below 768 px, the month view gives way to the MobileCalendar mockup (`PhoneCalendar`,
chosen by `CalendarRoute`); `?vue=semaine` keeps the week view.

- **Header**: the month of the day chosen, « Décembre 2026 », with the arrows « Semaine
  précédente » and « Semaine suivante », which go to the Monday of the week before or after.
- **Week** (`WeekStrip`): a group, « Jours de la semaine », of seven buttons, each with its
  short weekday, its number and a dot when it has posts, and named by its day in full and the number
  of its posts, « jeudi 3 décembre, 2 publications », the day alone without any; today on the light
  accent and the current date, the day chosen on the accent and pressed. Choosing a day writes it
  in `?jour=` in place of the day before in the history.
- **Day chosen**: « Aujourd’hui, jeudi 3 décembre » or « Vendredi 4 décembre », then its posts as on
  a tablet (`DayEntries`, shared with `DayPanel`), « Déplacer » as an icon button; without any, « Rien de prévu ce jour-là » and,
  for admins and editors, « Programmer une publication », which opens the editor.
- **Reading**: one `GET /calendar` per week, as the week view. The week on screen stays, its day
  busy (`aria-busy`), while the next one loads. No network filter: every post shows.

## Week

The week view (`/calendrier?vue=semaine`, CalendarWeek mockup) shows the week of `?jour=`, or the
current one: « Semaine du 30 novembre », the arrows of the previous and next weeks around
« Aujourd’hui », the switch to the month view, which keeps the day, and « Nouvelle publication »
for admins and editors, in the header that both views share (`CalendarHeader`). Under it come the
hours of the week, and the detail of a post on their right; when the page has no room for the
780 px of the week beside the 300 px of the detail, the detail goes under the week.

A phone, which has no mockup of the week, shows one column (`WeekList`): the detail first, then
the days of the week that have posts, each titled as the day of the phone calendar (« Aujourd’hui,
jeudi 3 décembre ») with its posts; a day without posts is left out. A post of the list opens its
detail at the top of the page, as a post of the phone calendar does.

- **Reading**: one `GET /calendar` per week. While the next week loads, the week and the detail are
  busy, and the posts of the previous week neither show nor stay in detail.
- **Hours**: from 08:00 to 20:00, 56 px an hour. Each day shows under its short weekday and its
  number, today on the accent color with the line of the time it is (`dangerStrong`). Each post
  sits at its time, from 08:00 to 19:00; posts less than an hour apart share the width of their
  day, side by side. A post before 08:00 or after 19:00 is not moved into the hours: a row
  « Avant 8 h » above them, or « Après 19 h » under them, lists it with its real time, one post
  under the other (decision of 6 December 2026). Each row shows only when the week has such a
  post, and takes the height of the day that has the most, so that the days stay aligned. A post
  shows its time and its title cut on one line, the short form of `CalendarEvent`, which keeps its
  state for screen readers.
- **Detail**: each post is a button, pressed and outlined while it is detailed. The detail is that
  of `?publication=`, or else the next post to go out, or else the first one of a past week; a
  click keeps the post picked in the address without a new step of the history. It shows the
  state of the post, « Par Camille Roux », its title, « Jeudi 3 décembre à 12 h 00 », its networks
  and its text, then « Modifier », which opens it in the editor (`/publier/<id>`), for admins and
  editors, but for a published post, and « Déplacer » for who may move the post. A week without a
  post says « Aucune publication cette semaine. ».
- **« Voir l’aperçu »**, for everyone: the full preview of the editor (`FullPreview`, see
  [Editor](post-editor.md)) over the calendar, with the post on each of its accounts at its planned
  moment, the thread note of X, and « Retour au calendrier » in place of « Retour à l’édition »,
  without a primary action. Escape closes it too, and the focus goes back to the button.
- **« Dupliquer »**, for admins and editors, whatever the state of the post: one `POST /posts`
  saves a new draft of the user with the title, the text, the thread, the accounts and the media
  of the post, without its planned date nor its repetition, then the editor opens the copy
  (`/publier/<new id>`). The button waits while the copy saves; a failure shows « Impossible
  d’enregistrer le brouillon. » with « Réessayer », and the calendar stays.

## Code

In `apps/web/src/`, and `apps/web/e2e/` for the journeys:

- **Calendar**: `features/calendar/`: `CalendarRoute`, `components/CalendarHeader`, `CalendarPage/` with `NetworkFilters`, `MonthGrid` and `MonthSummary`, and `TabletMonth` and `DayPanel` for a tablet, `PhoneCalendar/` with `WeekStrip` for a phone, `components/DayEntries` shared by both, `WeekPage/` with `WeekGrid` and `PostDetail`, `components/NetworkList` and `components/PostPreview` shared with the Review screen, `useHiddenNetworks`, `useDuplicatePost`, `components/MoveDialog` with `useMoveOpening`, `useMovePost` and `useFocusMovedPost`, `useMonthDrag` and `useWeekDrag` over `usePostDrag`, with `usePointerDrag`, `useArrowHold`, `useTurnedPage`, `usePendingMoves`, `useSettledPost`, `components/HeldEvent`, `components/HeldCard` and `components/MoveAnnouncer` for the drag, `components/UnscheduleDialog` with `useUnschedulePost`, the days in `utils/days.ts`, the month in `utils/month.ts`, the week in `utils/week.ts`, `utils/weekLayout.ts` and `utils/weekDrag.ts`, the posts in `utils/entries.ts` and `utils/selectedDay.ts`, the copy in `utils/duplicate.ts`; `utils/posts.ts`: `namePost`, shared with the failure screen

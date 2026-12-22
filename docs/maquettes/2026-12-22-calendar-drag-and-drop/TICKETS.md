# Tickets

Five tickets, in order. Each one can be merged alone. The first two already give the whole feature
without dragging; the last three add the gesture. The behavior is in `README.md`, the texts in
`texts.md`: a ticket names the sections it builds.

| # | Title | Priority | Needs |
| --- | --- | --- | --- |
| 1 | API: change the date of a planned post in one operation | P1 | |
| 2 | Move a post with a « Déplacer » dialog, on every view | P1 | 1 |
| 3 | Drag a post to another day in the desktop month | P2 | 2 |
| 4 | Drag a post to another day and time in the week | P2 | 3 |
| 5 | Drag a post with a finger, on tablet and phone | P2 | 4 |

The dragging tickets need no package by name: the session chooses between a package and its own code,
under the dependency rules of the repository.

## 1. API: change the date of a planned post in one operation

**Priority**: P1

Today `PATCH /posts/{post_id}` refuses any post but `draft` and `changes_requested` (409
`post-not-editable`). Moving a scheduled post would take `unschedule`, `PATCH`, then `schedule`, and a
failure in the middle would leave a draft that silently never goes out. Build one operation that
changes only the date, in one transaction. The session chooses the route and the shape.

Acceptance criteria:

- The operation takes the new date and the date the caller saw. It returns the post as it now is.
- `draft` and `changes_requested` move for admins and editors; `scheduled` for admins and for editors
  whose posts need no review; `pending_review` for admins only. The status never changes.
- Every other case is refused without any change, with a distinct error code for each: no right to
  move this post; approved post of an editor whose posts need a review; published or being sent;
  failed; new date in the past; post changed since the caller saw it.
- A viewer, and a member of another workspace, are refused as on the other operations on posts.
- The queued `publish_target` jobs of the post follow the new date in the same transaction, for every
  account of the post. After the move, no job remains at the former date, and a post goes out once.
- A move and the worker taking the job at the same moment give either a moved post or a refusal
  (« being sent »), never both. A test covers it.
- If any step fails, the post and its jobs keep their former date.
- A daily post keeps its repetition: the next one is created at the new time of day.
- A move of an approved post ends `can_cancel_decision`. A move back does not restore it.
- The post tells the web app whether the current user can move it and, if not, why, so that the
  rules live in one place.
- `docs/posts.md` and `docs/queue.md` say what moves. The sentence « A scheduled post can be neither
  changed nor deleted » is corrected.

**Files**: `README.md` sections 1 and 6.

## 2. Move a post with a « Déplacer » dialog, on every view

**Priority**: P1

The « Déplacer » action and its dialog, on the desktop, tablet and phone calendars. This is the whole
feature for the keyboard and screen readers, and it stays the way to reach a far date.

Acceptance criteria:

- « Déplacer » sits where section 5 of the README says: in the detail after « Modifier », on each row
  of the tablet day panel, on each card of the phone day and week list. It is absent when the user
  cannot move the post, and for viewers.
- An editor whose posts need a review reads the reason in the detail of an approved post, in place of
  « Déplacer ».
- The dialog reuses the date and time fields of « Programmer » (`ScheduleFields`), without the repeat
  checkbox, and opens on the current date and time of the post. On a phone, it is a bottom panel with
  48 px fields.
- A past date is refused in the dialog, before any request. A daily post shows the line on the rest of
  the series.
- A failed save keeps the dialog open with what was typed, the notice and « Réessayer ».
- A saved move shows its toast with « Annuler », which puts the former date back. One such toast at a
  time.
- A post changed, deleted or sent meanwhile shows its error toast with « Fermer », and the calendar
  loads again.
- The calendar, « À venir » and the counters show the new date without a reload of the page, with
  network filters on too.
- From the week, a move to another week shows that week with the detail open.
- Keyboard: every step works with Tab, Enter, Space and Escape. The focus starts on « Date » and goes
  back to « Déplacer » on closing.
- Screen reader: the dialog is named by its title and described by the current date; its errors are
  tied to their field; the buttons of rows and cards name their post.
- Every button is at least 44 × 44 px.

**Files**: `README.md` sections 1, 5, 6 and 7; `texts.md` sections 1, 2 and 5;
`mockups/move-dialog.html`, `move-dialog-daily.html`, `move-dialog-failed.html`,
`move-dialog-past-time.html`, `phone-rest.html`, `phone-move-panel.html`, `messages.html`, and
`week-drag.html` and `tablet-drag.html` for the place of the button.

## 3. Drag a post to another day in the desktop month

**Priority**: P2

Dragging with a mouse or a pen in `MonthGrid`, from 1200 px. It brings what the next two tickets
reuse: the states of `CalendarEvent`, the motion tokens, the live region, the refusals.

Acceptance criteria:

- `CalendarEvent` in `@fanal/ui` has the states movable (hover and focus with the grip), lifted, place
  left behind, saving and just moved, each with a story. `motion-fast`, `motion-base` and
  `motion-ease` are in `tokens.json`, and the usage of `shadow-dialog` names the held post.
- A drag starts after 6 px of movement. A plain click still opens the week of the post, and the click
  that ends a drag opens nothing.
- The aimed day shows the target state with the time the post keeps. A drop saves at once and keeps
  the time on the clock, across a change of summer time too.
- Past days and days of another month are washed during the drag, show their reason when aimed at,
  and give it in a toast on a drop.
- A drop on today when the time has passed puts the post back and opens the dialog of ticket 2 on
  today, with its error and the focus on « Heure ».
- Holding the post over a header arrow turns the month after 600 ms, then every 900 ms.
- The post shows at its new place at once, with « Enregistrement… » after 300 ms. A failure puts it
  back with « Réessayer ».
- A post that cannot move has no grip and is not lifted; trying gives the reason to admins and
  editors. Viewers get nothing.
- Escape or a release outside puts the post back. A drop on its own day sends no request.
- With `prefers-reduced-motion`, nothing travels.
- Keyboard: Tab and Enter work as before, and the grip is not a stop. Focus is on the moved post after
  a drop.
- Screen reader: lifted, target, refused target and cancelled are said once each in a polite live
  region; the result is said by the toast alone.

**Files**: `README.md` sections 2, 3, 4, 6 and 7; `texts.md` sections 3 to 6; `tokens.json`;
`mockups/month-drag.html`, `month-saved.html`, `event-states.html`, `messages.html`,
`move-dialog-past-time.html`, `calendar-move.css`.

## 4. Drag a post to another day and time in the week

**Priority**: P2

Dragging with a mouse or a pen in `WeekPage`, on tablet and desktop.

Acceptance criteria:

- The time follows the top edge of the held card, by steps of 15 minutes, from 08:00 to 19:00. The
  card and a chip in the hour column show the exact time while the post is held.
- The aimed slot has a dashed outline at the size of the post. A slot already taken is accepted.
- Slots before now are washed, show « Heure passée » when aimed at, and refuse the drop with a toast.
- « Avant 8 h » and « Après 19 h » accept a drop only when the week already shows them: the dialog
  opens on the aimed day with the time of the post. The grid never shifts during a drag. A post
  dragged out of them takes the time of its slot.
- Holding the post over a header arrow turns the week after 600 ms, then every 900 ms.
- The grid scrolls when the post is held within 48 px of its edge.
- A plain click still opens the detail. When the moved post is the one in the detail, the detail shows
  the new date.
- Saving, saved, failure, refusals, Escape, reduced motion, keyboard and screen reader work as in
  ticket 3.

**Files**: `README.md` sections 2, 3, 4, 6 and 7; `texts.md` sections 3 to 6; `mockups/week-drag.html`,
`event-states.html`.

## 5. Drag a post with a finger, on tablet and phone

**Priority**: P2

The long press in the tablet month, the phone day and the week on a touch screen.

Acceptance criteria:

- A press of 400 ms with at most 8 px of movement lifts the post, with a short vibration where the
  device has one. A quicker or longer movement scrolls the page as before. A tap still opens the post.
- The long press opens no menu of the browser and selects no text.
- The held card is the compact card, above the finger, with the aimed date and time. The target is the
  day under the finger, and neither the finger nor the card hides it.
- Tablet month: a row of the day panel is dropped on a day of the month above; the time stays, and the
  selected day does not change. The lines inside the day cells are not draggable. A mouse on a tablet
  works too.
- Phone: a card of the day is dropped on a day of the week strip, which stays on screen during the
  drag; the time stays. The week list has no dragging.
- Week on a touch screen: the same as ticket 4, started by the long press.
- A drop on today when the time has passed opens the dialog, or the panel on a phone, on today.
- A call, a notification or a second finger that interrupts the gesture puts the post back.
- Refusals, saving, failure, reduced motion and screen reader texts work as in ticket 3. With a
  screen reader on, « Déplacer » stays the way: the long press is not needed for anything.
- Checked on a real iPhone and a real iPad, since a headless browser does not show the scroll and the
  long press as they are.

**Files**: `README.md` sections 2 (« The card held by a finger »), 3, 4 and 7; `texts.md` sections 3 to
6; `mockups/tablet-drag.html`, `phone-rest.html`, `phone-drag.html`, `event-states.html`.

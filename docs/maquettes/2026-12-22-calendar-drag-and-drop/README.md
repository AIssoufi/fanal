# Fanal: move the posts of the calendar

Design package of 2026-12-22, from `BRIEF.md`. It adds one interaction to the existing calendar:
moving a post to another day or time, by dragging it or with a « Déplacer » action. The layout, the
components and the texts of the calendar stay as they are, and no existing mockup is replaced.

| File | What it holds |
| --- | --- |
| `README.md` | The behavior: gestures, targets, rules, states, motion, accessibility |
| `texts.md` | Every French text the move adds, final |
| `tokens.json` | The three motion tokens to add to `docs/design-system/tokens.json` |
| `mockups/*.html`, `mockups/calendar-move.css` | The 13 boards, plain HTML and CSS |
| `captures/*.png` | One capture per board, same name |

The tickets of the package are the issues #208 to #212, in order.

| Board | Size | What it shows |
| --- | --- | --- |
| `event-states` | 1200 × 1062 | Every state of a post, a day, a slot, a header arrow, a touch-held card |
| `messages` | 1200 × 1300 | Every toast, and the detail of a post that its reader cannot move |
| `month-drag` | 1440 × 1100 | Month, desktop: « Nouvelles suspensions » held from the 10th over Friday 18 |
| `month-saved` | 1440 × 1100 | The same month once saved, with « Annuler » |
| `week-drag` | 1440 × 1000 | Week: « Soufflage en direct » held from Thursday 18:00 over Friday 14:45; « Déplacer » in the detail |
| `tablet-drag` | 834 × 1194 | Month, tablet: a row of the day panel held over Tuesday 8 |
| `phone-rest` | 390 × 844 | Phone at rest, with the « Déplacer » buttons |
| `phone-drag` | 390 × 844 | Phone: a card held over Saturday 5 in the week strip |
| `phone-move-panel` | 390 × 844 | The « Déplacer » panel on a phone |
| `move-dialog` | 720 × 600 | The « Déplacer » dialog |
| `move-dialog-daily` | 720 × 660 | The same for a daily post |
| `move-dialog-past-time` | 720 × 600 | The same after a drop on today, when the time has passed |
| `move-dialog-failed` | 720 × 680 | The same after a failed save |

In the boards, now is **Thursday 3 December 2026 at 10:20**, not 13:16 as in the existing calendar
mockups, so that « Portrait de verrier » (12:00) is still to come and can move. A few texts of
`texts.md` appear on no board: the reasons « Autre mois » and « Heure passée » (they look like « Jour
passé » in `event-states`), « Déplacement… », « Choisissez une date et une heure. », the tablet message
for a day of another month, and what only screen readers say.

## 1. Who moves what

| Status | Moves? | After the move |
| --- | --- | --- |
| `draft`, `changes_requested` | Admins and editors | Same status, new planned date |
| `scheduled` | Admins, and editors who need no review | Still scheduled, at the new date |
| `scheduled`, for an editor whose posts need a review | No: the approval covers the date | The reason, and how to change the date |
| `pending_review` | Admins only | Still to review, at the new date |
| `published`, or being sent | No | |
| `failed` | No: its own screen handles it | |

- **Viewers** see the calendar as it is today: no grip, no grab cursor, no « Déplacer », no reason.
- **The past**: a post never moves before now. A draft or a post to review whose date has passed may
  move to a date to come.
- **Time zone**: the user's, as everywhere in the calendar. When only the day changes, the time on
  the clock stays the same across a change to or from summer time. A time that does not exist that
  day becomes the next valid one; a time that occurs twice takes the first.
- **Daily post**: moving it moves the rest of the series, since the next one is created from the one
  that goes out. The dialog says it before, the toast after; for a post still to review, the toast
  says instead that it still needs a review.
- **Post on several accounts**: one post, one date. Every account moves with it.
- **Network filters**: a move works with filters on. A post on several networks moves on all of them,
  and its card already shows them all.
- **A slot already taken** is never refused: the posts share the width of the day, as today.
- **Approved post moved by an admin**: « Annuler ma décision » is no longer offered. The « Annuler »
  of the move restores the date only.
- **« À venir » and the counters** follow the move at once. Nothing is dragged from « À venir ».

## 2. The gestures

| | Mouse and pen | Touch |
| --- | --- | --- |
| Start | 6 px of movement with the primary button down | Press of 400 ms with at most 8 px of movement; more scrolls the page |
| Feedback of the start | The card lifts | The card lifts, with a short vibration where the device has one |
| Plain click or tap | Unchanged: opens the week, or the detail | Unchanged |
| Cancel | Escape, or a release outside the targets | A release outside the targets, or a gesture the system interrupts |
| Aimed target | The day or column under the pointer | The day or column under the finger |

- The click that follows a drag is swallowed, so a drop never opens the week or the detail.
- A long press never opens the link menu of the browser and never selects text.
- Near an edge of the scrolled area (48 px), the page scrolls while a post is held.
- The place of origin is never a target. Aimed at, it takes no target state and no refused state, even
  when its date has passed: it keeps the look of the place left behind. A drop there cancels the
  move: no request, no toast.
- While a post is being saved, it cannot be lifted again; the others can.

These numbers are named constants of the feature, not design tokens.

### Month, desktop (from 1200 px): `MonthGrid`

The day changes, the time stays. The drop saves at once.

A large touch screen gets this month too, such as a 13 inch tablet in landscape (1366 px): a long
press lifts the post there, which becomes the compact card, and everything else works as with a
mouse, header arrows included.

- Target: any day of the shown month from today on. Its cell takes the target state and shows the
  time the post keeps.
- Past days are refused with « Jour passé », whatever their month; the other days of another month are
  refused with « Autre mois ». The day of origin is never refused.
- **Another month**: holding the post over a header arrow for 600 ms turns the page, then again every
  900 ms while it stays there. The outline of the arrow fills during the wait. The « Déplacer »
  dialog does the same without dragging.
- **The page turned, then nothing was moved** (Escape, a release outside the targets, a drop on a
  refused target or on the place of origin, a drop that opens the dialog): the calendar shows again,
  at once, the month it showed when the post was lifted, and the post goes back to its place there.
  The turned pages leave no entry in the history of the browser. After an accepted drop, the view
  stays, even when the save fails.
- **Today, when the time of the post has passed**: the post goes back to its place and the dialog
  opens on today, with the time of the post, the error « Cette heure est passée. Choisissez une date
  et une heure à venir. » and the focus on « Heure » (`move-dialog-past-time`).

### Week (`?vue=semaine`), tablet and desktop: `WeekPage`

The day and the time change. The drop saves at once.

- The pointer chooses the column of the day and the row: the hours, « Avant 8 h » or « Après 19 h ».
  In the hours, the time comes from the top edge of the held card, by steps of **15 minutes**, from
  08:00 to 19:00, the slots the grid shows (56 px per hour, so 14 px per step). A card that sticks out
  of the hours takes 08:00 or 19:00. The dashed outline always shows the place that the drop will
  take.
- The place of origin is the point where the post was lifted: the post is there while the top edge of
  its card is less than half a step (7 px) away from that point, on the same day, whatever its
  minutes. From 7 px on, the nearest step is a normal target. A post of 09:20 put back keeps 09:20;
  7 px lower, it takes 09:30.
- Held by a finger, the post follows the same rule, as if its card had stayed under the finger at the
  point where it was taken: a finger that stays still keeps the time, one that goes down 56 px adds an
  hour. The compact card only writes the time, its own top edge aims at nothing.
- While the post is held, its card shows the exact time, and so does a chip in the hour column.
  Over « Avant 8 h » or « Après 19 h », the card keeps the time of the post, the one that the dialog
  proposes, and there is no chip.
- Slots before now are washed and refused with « Heure passée ». So is « Avant 8 h » or « Après 19 h »
  when the whole row has passed: both on a past day, and « Avant 8 h » today from 08:00 on.
- **« Avant 8 h » and « Après 19 h »** are targets only when the week already shows them, so that the
  grid never shifts during a drag. Aimed at, the row takes the dashed outline over its whole height. A
  drop there opens the dialog on the aimed day with the time of the post, since these rows hold no
  exact position. A post dragged out of them into the grid takes the time of the slot.
- Another week: the header arrows, as in the month, with the same return to the first week, and its open
  detail, when nothing was moved.

### Month, tablet (768 to 1199 px): `TabletMonth`, `DayPanel`

A row of the day panel is held and dropped on a day of the month above; the time stays. The small
lines inside the day cells are not draggable: they are too small for a finger. The selected day stays
the day of origin, during the drag and after it. Another month: the dialog.

### Phone (below 768 px): `PhoneCalendar`, `WeekStrip`

A card of the day is held and dropped on a day of the week strip; the time stays. The strip stays on
screen during the drag. Another week: the dialog. In `WeekList` (`?vue=semaine`), which lists only
the busy days, there is nothing to drop on: « Déplacer » only.

### The card held by a finger

A finger would hide a card kept in its place. So a touch-held card becomes a compact card, 264 px
wide, with the title and the aimed date and time. It floats above the finger: its bottom edge is
64 px above the contact point, it is centered on the finger and stays 8 px inside the screen. The
target is the day **under the finger**, never the one under the card.

Near the top of the screen, the card stops 8 px from the edge while the finger comes closer. As soon
as it would cover the contact point, it goes below, its top edge 64 px under that point, without
animation.

Over a refused target, the card takes the colors of the refusal, and its date line becomes the icon
and the reason, in the words given to screen readers: « Mercredi 2 décembre, jour passé ». Away from
any target, it shows the date and the time of origin, since a drop there changes nothing. The line
wraps, it is never cut.

With a mouse or a pen, a post of the desktop month or of the week, about as wide as a day, keeps its
size and the point where it was taken. A row of the day panel (tablet) or a card of the day (phone) is
much wider than the day aimed at: it becomes this compact card too, at the same place above the
pointer.

## 3. The states

Every value is a token of `docs/design-system/tokens.json`. A state is never told by color alone.

| State | Look |
| --- | --- |
| Rest | Unchanged |
| Hover, mouse only | `accent` border, six-dot grip at the top right, 8 × 14 px, inside the right padding of the card so that it never covers the text, cursor `grab` |
| Keyboard focus | The focus ring of the kit, and the grip |
| Lifted | 2 px `accent` outline, `shadow-dialog`, cursor `grabbing` |
| Place left behind | `surface-sunken` background, dashed `ink-muted` outline, muted title, « 09:30 · Déplacement », no networks |
| Target day (month, tablet, phone) | `accent-tint` background, 2 px `accent` outline. Desktop month: dashed label with a clock and the time. Tablet: the same label without the clock. Week strip of the phone: no label, the held card gives the date and the time |
| Target slot (week) | Dashed 2 px `accent` outline at the size of the post |
| Day or slot not proposed, during a drag | `surface-sunken` wash |
| Refused target, when aimed at | `danger-tint` background, `danger-strong` outline, icon and written reason, cursor `not-allowed`. In the week, the held card hides the slot, so the icon and the reason are written in a label that follows the card, `space-1` below it, or `space-1` above it when the label would end less than `space-2` from the bottom of the window. The label stays at least `space-2` away from the right edge of the window. The compact card writes the reason itself, so it has no label, and a day of the week strip shows only the background and the outline |
| Header arrow, held over | `accent-tint` background, `accent` outline that fills in 600 ms |
| Saving | The post is already at its new place, with the loading mark and « Enregistrement… » in place of the time and status, after 300 ms of waiting; it cannot be lifted. It keeps its height. In a narrow post, an ellipsis cuts the word; with less than 40 px (`space-10`) for it, the mark stays alone. Screen readers always get the whole word |
| Saved | 2 px `accent` outline for as long as the toast with « Annuler » |
| Failure | The post is back in its place; error toast with « Réessayer » |
| Cannot move | Unchanged: no grip, normal cursor; the click still works |

- The grip is decorative (hidden from screen readers) and never shown on touch, to viewers, or on a
  post that cannot move.
- `shadow-dialog` gets a second use: add « Publication tenue pendant un déplacement » to its usage.
- The states of a post go into `CalendarEvent` (`@fanal/ui`), with a story each.

**A post that cannot move** is not lifted. When an admin or an editor tries to drag it, a neutral toast gives the
reason (`texts.md`, section 4). The editor who cannot move an approved post also reads the reason in
the detail, in place of « Déplacer ». « Modifier » goes too, since the editor opens this post
read-only. « Annuler la programmation » takes its place, with a confirmation: this editor cannot
schedule the post again without a review.

**A drop on a refused target** puts the post back and gives the reason in a neutral toast.

## 4. Motion

| Movement | Normal | `prefers-reduced-motion` |
| --- | --- | --- |
| Hover, target shown or hidden | `motion-fast`, 120 ms | Immediate |
| Dropped post joins its place; refused or cancelled post goes back | `motion-base`, 180 ms, `motion-ease` | Immediate: the post is at its place |
| Held card | Follows the pointer, no delay, no tilt, no scale | Same |
| Outline of the header arrow | Fills in 600 ms | Full outline at once; the page still turns after 600 ms |
| Loading mark | The `spin` of the kit | Still, as the kit already does |

## 5. « Déplacer », the same move without dragging

The dialog is the one path for the keyboard, screen readers and anyone who does not drag (WCAG 2.2,
2.5.7). The grid itself has no keyboard dragging: one path that works everywhere is easier to learn.

| View | Where « Déplacer » sits |
| --- | --- |
| Month, desktop | In the detail, one step away: Enter or a click on the post opens its week with the detail |
| Week, tablet and desktop | In the detail (`PostDetail`), right after « Modifier » |
| Month, tablet | A text button on each row of the day panel, 44 px high |
| Phone, day and week list | A 44 × 44 px icon button on each card, named « Déplacer « Portrait de verrier » » |

The buttons on rows and cards are siblings of the link that opens the post, never inside it. The
button is absent, not disabled, when the reader cannot move the post.

**The dialog**, « Déplacer la publication »:

- The description says the current date. The fields are those of « Programmer » in the editor
  (`ScheduleFields`): date, time, time zone, usual slots. No repeat checkbox: a move does not change
  the repetition.
- It opens on the current date and time of the post, with the focus on « Date ». After a drop that
  needs a time, it opens on the aimed day with the focus on « Heure ». When the main pointer is a
  finger (`(pointer: coarse)`), the focus goes to the title in both cases: on an iPhone, the focus on
  a date or time field opens the picker of the system at once, which hides the panel.
- A line above the footer says the chosen date in words. For a daily post, it says that the rest of
  the series follows.
- « Annuler » and « Déplacer », the only `accent` button. While saving, « Déplacement… », and the
  dialog cannot be closed by accident.
- A past date shows the error under the fields. A failed save shows its notice in the dialog, which
  stays open with what was typed; the button becomes « Réessayer ».
- The same date and time as before: « Déplacer » closes the dialog, without request or toast.
- Escape, « Annuler » and « Fermer » close it, and the focus goes back to « Déplacer ».
- After a move to another week from the week view, the calendar goes to that week with the detail of
  the post still open. In the month and on a phone, the view stays and the toast says the new date.
- Phone: a panel from the bottom, fields and button 48 px high.

## 6. After the drop

- **Saved**: a toast says the new date, with « Annuler ». Like the other confirmations of the app, it
  goes away after 5 seconds, a time that stops while it is hovered or focused. A new move takes the
  toast of the previous one away: one « Annuler » at a time.
- **« Annuler »** puts the post back at its former date, then says so. If that date has passed
  meanwhile, nothing changes and the toast says why.
- **Failure** (network, server): the post goes back, the toast stays until « Réessayer », which plays
  the same move again.
- **Someone else changed the post**: the request carries the date the user saw, so that the server can
  tell. The move is not applied, the calendar loads again and shows the post as it now is, or no
  longer shows it when it was deleted.
- **Already going out**: the move is not applied, and the calendar loads again.
- The errors with nothing to try again carry « Fermer »: an error of the app stays until the user
  acts.

## 7. Screen readers

- One polite live region for the move, apart from the toasts, says the texts of `texts.md`, section 6:
  lifted, target, refused target with its reason, place of origin when the post comes back over it,
  cancelled. The target is said when it changes, not at every movement.
- The result is said by the toast alone, never twice.
- The dialog is named by its title and described by the current date of the post. Its errors are tied
  to their field.
- After a drop, the focus is on the moved post at its new place; after a cancelled or refused move, on
  the post at its former place.
- Every target of touch is at least 44 × 44 px.

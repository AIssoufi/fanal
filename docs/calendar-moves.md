# How is a post moved or dragged in the calendar?

## Moving a post from the calendar

« Déplacer » opens « Déplacer la publication » (`components/MoveDialog/`, design package of
22 December 2026), which changes the date of a post without dragging it, on every width.

- **Where**: in the detail of the week, after « Modifier »; on each post of the day panel of a
  tablet; as a 44 px icon button on each card of a phone, the list of the week included. The button
  shows only when the API says that the user may move the post (`move.allowed`), and names its post
  on a row or a card. In place of the button, the detail tells an editor whose posts need a review
  why an approved post stays (`move.reason` `review_required`), with « Annuler la programmation » in
  place of « Modifier », which would open the post read-only.
- **« Annuler la programmation »** (`components/UnscheduleDialog/`, `hooks/useUnschedulePost/`,
  decision of issue 219): after a confirmation, since scheduling the post again needs a review, one
  `POST /posts/{post_id}/unschedule` takes the post back to the drafts at the same date. The week
  stays, and the focus goes to « Déplacer ». A 409 closes the dialog, reads the calendar again and
  says that it is too late; any other failure keeps the dialog open with its notice.
- **Fields**: the date, the time, the time zone and the usual slots of « Programmer »
  (`components/PlannedDateFields/`, shared with the editor), on the date of the post, the focus on
  « Date ». When the main pointer is a finger (`TOUCH_MEDIA`), the focus goes to the title instead,
  also after a drop that needs a time: on an iPhone, the focus on a date or time field opens the
  picker of the system, which hides the panel. A line says the date chosen, or that the rest of a
  daily series follows. A missing or past date shows under its field before any request; the same
  date closes the dialog.
- **Saving** (`hooks/useMovePost/`): one `POST /posts/{post_id}/move` with the date the user saw.
  It fails at once while offline instead of waiting for the network. A failure keeps the dialog
  open with what was typed and « Réessayer ». Once saved, every list of posts is read again.
- **Toasts**, one at a time (`group` of `showToast`): the new date with « Annuler », which moves the
  post back unless its former date has passed; or, with « Fermer », why the post cannot move any more
  (changed or deleted, gone out, failed, or no longer the user's to move), and the calendar is read
  again. A refused « Annuler » gives the same reasons, but says of a post changed or deleted that the
  undo was not saved.
- **After a move**: the week goes to that of the new date with the detail open and the focus on
  « Déplacer » (`hooks/useFocusMovedPost/`), and follows « Annuler » back while it still details the
  post. A tablet and a phone keep their day, after a drop too; when the post left it, the focus goes
  to its title.

## Dragging a post in the month

On a desktop, a post of the month view is dragged to another day (design package of 22 December
2026). It is saved at the drop, without a dialog, and keeps its time on the clock of the user, across
a change of time too. « Déplacer » does the same without a mouse.

- **Who and what**: a user who may write lifts a post whose `move.allowed` is true, which shows a
  grip on hover and focus. The grip is not a tab stop. Trying another post tells why it stays
  (`getDragRefusalText`); a viewer gets nothing.
- **Gesture** (`hooks/usePointerDrag/`): a mouse or a pen, after 6 px; a shorter movement stays the
  click that opens the week, and the click that ends a drag opens nothing. Near the top or the
  bottom of the window, the page scrolls. Escape, a release out of the days or on the day of the
  post, and a window that loses the focus put it back without a request.
- **Days** (`utils/drag.ts`): the day aimed at shows the time kept. Past days and those of the other
  months are dimmed, say why when aimed at and in a toast on a drop. A drop on today once the time
  has passed opens « Déplacer la publication » on today, its error shown, the focus on « Heure ».
- **Other months** (`hooks/useArrowHold/`): holding the post over an arrow of the header turns the
  month after 600 ms, then every 900 ms. The months turned stay out of the address and of the history
  (`hooks/useTurnedPage/`): when nothing moves, the first month shows again at once.
- **Saving** (`hooks/usePendingMoves/`): the post shows at its new day at once, with
  « Enregistrement… » after 300 ms. It goes back when the move fails, with « Réessayer ». Its new
  place keeps an outline as long as the toast with « Annuler » shows, and takes the focus
  (`hooks/useSettledPost/`).
- **Screen readers** (`components/MoveAnnouncer/`): a polite live region says the lift, each day
  aimed at, « place d’origine » included, and the end without a move, once each; the toast alone says the result.
- **Reduced motion**: with `prefers-reduced-motion`, nothing moves on its own.

## Dragging a post in the week

On a desktop and a tablet, a mouse or a pen drags a post of the week to another day and another time
(`hooks/useWeekDrag/`). Who may lift it, the gesture, the save, the screen readers and the reduced
motion are those of the month: both views share `hooks/usePostDrag/`.

- **Time** (`utils/weekDrag.ts`): the pointer chooses the day, the top edge of the card held chooses
  the time, by steps of 15 minutes from 08:00 to 19:00. The card and a chip in the hours column show
  it. A dashed outline at the size of a post marks the slot; a taken slot is accepted. Less than 7 px,
  half a step, away from the point where it was lifted, on its own day, the post is at its place and
  keeps its time, whatever its minutes.
- **Past slots** are washed. Aimed at, they turn to the danger tint, and « Heure passée » shows under
  the card, which covers the slot, or above it near the bottom of the window, and stays 8 px away from
  the right edge (`placeRefusal`); a drop there moves nothing and says why in a toast.
- **« Avant 8 h » and « Après 19 h »** take a drop only when the week already shows them, and the rows
  stay as they are during the drag (`WeekGrid/hooks/useSteadyOffHours/`). The drop opens « Déplacer
  la publication » on the day aimed at with the time of the post, the focus on « Heure ». A row that
  has entirely passed refuses the post.
- **Other weeks**: the arrows of the header, as in the month. When nothing moves, or when the drop
  opens the dialog, the first week shows again with its detail open.
- **Narrow grid**: held less than 48 px from its left or right edge, the grid scrolls.
- **The post in the detail** shows its new date there as soon as it is dropped.

## Dragging a post with a finger

On a touch screen, a long press lifts a post; everything after the lift is that of the month and of
the week above. « Déplacer » does the same without the gesture, with a screen reader above all.

- **Long press** (`hooks/usePointerDrag/`, `constants/drag.ts`): 400 ms with at most 8 px of
  movement, then a short vibration where the device has one. A faster or longer movement scrolls the
  page, and a tap opens the post. `styles/touchHold.css.ts` turns off the menu and the selection of
  the browser on what can be held. Once a post is held, the page no longer scrolls under the finger:
  Safari only allows it to a `touchmove` listener that was there before the touch.
- **Interruptions**: a second finger, a call, a notification or a hidden page puts the post back.
- **Card held** (`components/HeldCard/`, `placeCompactCard`): the compact card, above the finger, with
  the date and the time aimed at, or why the place refuses it. It goes under the finger at the very
  top of the screen. The target is what the finger touches, never what the card covers.
- **Tablet month**: a row of the day panel goes to a day of the month above, with a finger or a
  mouse, which both hold the compact card. The small lines of the month are not
  dragged, the arrows do not turn the month, and a drop on a day of another month leads to
  « Déplacer ».
- **Phone**: a card of the day goes to another day of the week strip, which stays at the top of the
  screen meanwhile, a day of another month included; a mouse holds the compact card too. The list of the week has no drag.

## Code

In `apps/web/src/`, and `apps/web/e2e/` for the journeys:

- **Files**: among those of the [calendar](calendar-page.md#code)
- **Journeys**: `e2e/move.spec.ts`: a post moved from the week, a tablet and a phone; `e2e/drag.spec.ts`: a post dragged in the month; `e2e/week-drag.spec.ts`: a post dragged in the week; `e2e/touch-drag.spec.ts`: a post dragged with a finger on a tablet and a phone

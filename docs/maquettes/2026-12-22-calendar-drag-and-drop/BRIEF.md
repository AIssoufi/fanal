# Brief · Fanal: move the posts of the calendar by drag and drop

Requested by the owner to the fleet designer on 2026-12-22: « pour fanal, il faut donner la
possibilité de déplacer les items du calendrier (drag and drop) ». Repository: `AIssoufi/fanal`,
base branch `main`.

No ticket and no écart covers it, and no mockup shows it: today, changing the date of a post means
opening it in the editor, and a scheduled post must first go back to the drafts.

**This is a small package**: one interaction added to the existing calendar, not a redesign. The
layout, the components and the texts of the calendar stay as they are; draw only what the move adds.

## Users

Admins and editors of a workspace, who plan the posts of several social accounts. Viewers read the
calendar and move nothing: no grip, no grab cursor, no « Déplacer » for them.

## What the package must hold

Mockups in HTML and CSS with their captures, in the tokens and components of the design system, at
the widths of the existing calendar mockups, plus a `TICKETS.md`. Every text users see in French,
exact and final (and in any other language the app has: check), dates written as the calendar
already writes them.

### A. The move on each view

| View | Component | A drop changes |
| --- | --- | --- |
| Month, desktop (from 1200 px) | `MonthGrid` | the day; the time stays |
| Week (`?vue=semaine`), tablet and desktop | `WeekPage` | the day and the time |
| Month, tablet (768 to 1199 px) | `TabletMonth`, `DayPanel` | the day; the time stays |
| Phone (below 768 px) | `PhoneCalendar`, `WeekStrip`, `WeekList` | the day; the time stays |

- In the month, a post is a link to its week, and in the week a button that opens its detail: a
  plain click or tap keeps doing that. Give the threshold that turns a press into a drag (mouse),
  and the long press (touch) that keeps the page scrolling.
- In the week, 56 px make an hour: give the snap (proposal: 15 minutes) and show the exact time
  while the post is held.
- The rows « Avant 8 h » and « Après 19 h » of the week show only when needed and hold no exact
  position: say what a drop there does (proposal: it opens the date and time dialog of part C).
- Moving to another week or month: say how (proposal: holding the post over the arrows of the
  header turns the page on a desktop; elsewhere, the dialog of part C).
- « À venir » and the counters follow the move; nothing is dragged from « À venir ».

### B. The states

Post at rest and hovered (what tells it can be moved), post lifted, its place left behind, target
day or slot highlighted, forbidden target, saving, saved with « Annuler », failure with the post
back in its place and « Réessayer », post that cannot move (and how the user learns why). Give
the motion too, and its version for `prefers-reduced-motion`.

### C. The same move without dragging

Dragging is never the only way (WCAG 2.2, 2.5.7). Draw a « Déplacer » action, reachable by keyboard,
screen reader and touch, that opens a date and time dialog, reusing the date and time fields of the
« Programmer » dialog of the editor. Say where the action sits on each view. Give the texts the
screen readers announce (post lifted, target, moved, cancelled) and the keys if the grid itself
can be driven from the keyboard.

## Rules: what moves, and what a move does

Proposals of the designer. Check each one against `docs/posts.md`, the mockups and the closed écarts;
keep it unless a source contradicts it, and say so in the issue when you change one.

| Status | Moves? | After the move |
| --- | --- | --- |
| `draft`, `changes_requested` | Yes, for admins and editors | Same status, new planned date |
| `scheduled` | Yes, for admins, and editors who need no review | Still scheduled, at the new date |
| `scheduled`, editor whose posts need a review | No: the approval covers the date | The reason, and the way to change it |
| `pending_review` | Admins only | Still to review, at the new date |
| `published`, or being sent | No | |
| `failed` | No: its own screen handles it (« Réessayer », « Modifier pour X ») | |

- **The past**: a post never moves before now. A past day or slot is a forbidden target. A drop on
  today when the time of the post has already passed: proposal, the dialog of part C opens on today.
- **Time zone**: that of the user, as everywhere in the calendar. In the month, the time on the
  clock stays the same across a change to or from summer time.
- **Daily posts** (`repeat_rule` = `daily`): the next one comes back the next day at the same time, so
  moving it moves the rest of the series. Say it to the user, before or after the move.
- **Post on several accounts**: one post, one date: every account moves with it.
- **Network filters**: a move works with filters on and changes nothing hidden without saying so.
- **Someone else changed the post meanwhile** (published, deleted, moved): give the text, and what the
  calendar shows next.

## What the API lacks (for `TICKETS.md`)

`PATCH /posts/{post_id}` refuses any post but `draft` and `changes_requested` (409
`post-not-editable`). Moving a scheduled post would take `unschedule`, `PATCH`, then `schedule`: a
failure in the middle would leave a scheduled post as a draft, which would silently never go out.
So the first ticket is a single API operation that changes the date in one transaction, with the
queued `publish_target` jobs following it, and refuses a past date. Describe the need and its
acceptance criteria; the ticket's session chooses the route.

Order proposed: the API; the « Déplacer » dialog on every view (useful alone, and the accessible
way); dragging on the desktop (month, then week); dragging on tablet and phone. Keep the tickets few,
each one mergeable alone, with its keyboard and screen reader criteria. Ask for no new package by
name: the ticket's session chooses, under the dependency rules of the repository.

## Sources

- `docs/posts.md` at `origin/main`: « Calendar », « Rules », « Reviews », « Web app » › « Calendar ».
- `docs/maquettes/`: `Calendar`, `CalendarWeek`, `TabletCalendar`, `MobileCalendar`, `Scheduled`
  (`.dc.html`), `textes.md`, `decisions-6-decembre.md` (the decisions on the calendar and « À valider »).
- `docs/design-system/`: `CalendarEvent`, `StatusPill`, dialogs, notices, date and time fields, tokens,
  motion.
- The artifacts of the fanal row of `~/.claude/skills/fleet-designer/references/claude-designs.md`:
  read only, never modified.
- `apps/web/src/features/calendar/` at `origin/main`, for what exists today.
- The closed écarts: `gh search issues --repo AIssoufi/fanal "<words>" label:deviation --state closed`.

## Already settled

- Posts before 08:00 or after 19:00 are never shown inside the hours of the week (6 December 2026).
- A post to review shows « À valider » in the calendar, no longer « Programmée » (6 December 2026).
- Posts less than an hour apart share the width of their day, side by side: two posts at the same
  time are allowed, so a move never refuses a slot for being taken.

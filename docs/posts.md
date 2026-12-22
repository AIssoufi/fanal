# Posts

A post is written once for several social accounts of a workspace. The API lists, reads, writes, changes, deletes, moves and schedules the posts of the workspace of the signed-in user, and lists its social accounts; the queue of jobs publishes the scheduled posts ([Queue of jobs](queue.md)); the admins review the posts of the editors whose posts go through a review ([Reviews](#reviews)).

## Routes

| Route                                   | Does                                                                     | Answers                      |
| --------------------------------------- | ------------------------------------------------------------------------ | ---------------------------- |
| `GET /posts`                            | Lists the posts that the filters keep, with their thread and accounts    | 200, 401, 403, 422           |
| `POST /posts`                           | Saves a new draft of the signed-in user                                  | 201, 401, 403, 422           |
| `GET /posts/{post_id}`                  | Reads a post, such as a draft to resume in the editor                    | 200, 401, 403, 404, 422      |
| `PATCH /posts/{post_id}`                | Changes the values given of a draft, or of a post sent back by a review  | 200, 401, 403, 404, 409, 422 |
| `DELETE /posts/{post_id}`               | Deletes such a post for the whole team, with its thread and its accounts | 204, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/move`            | Changes the planned date of a post, and nothing else                     | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/schedule`        | Schedules a draft for its planned date                                   | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/publish-now`     | Schedules a draft for the time of the request, for the queue to send it  | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/unschedule`      | Sends a scheduled or failed post back to the drafts                      | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/retry`           | Sends a failed post again as it is, where it failed                      | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/submit`          | Submits a draft to the admins, for an editor whose posts need a review   | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/approve`         | Approves a submitted post, which is scheduled for its planned date       | 200, 401, 403, 404, 409, 422 |
| `POST /posts/{post_id}/request-changes` | Sends a submitted post back to its author with a comment                 | 200, 401, 403, 404, 409, 422 |
| `GET /posts/{post_id}/history`          | Tells what happened to a post: its draft, submissions and decisions      | 200, 401, 403, 404, 422      |
| `GET /accounts`                         | Lists the social accounts of the workspace, with their activity          | 200, 401, 403                |
| `GET /hashtags`                         | Lists the hashtags that the posts of the workspace use, with their uses  | 200, 401, 403, 422           |
| `GET /mentions`                         | Searches the accounts that a post may mention, by name or handle         | 200, 401, 403, 422           |
| `GET /calendar`                         | Lists the posts planned in a period, for the calendar                    | 200, 401, 403, 422           |

Every route reads the access token in `Authorization: Bearer`, as the `/me` routes do ([Authentication](authentication.md#routes)), and works on the first workspace of the user. Without a database, every route answers 503.

## Filters of the list

| Parameter | Keeps                                                                                                | Default       |
| --------- | ---------------------------------------------------------------------------------------------------- | ------------- |
| `status`  | The statuses given, repeated for several: `status=draft&status=changes_requested`                    | Every status  |
| `network` | The posts that go out on this network, by one of their accounts at least                             | Every network |
| `q`       | The posts whose title, body or a message of the thread holds this text, whatever the case (200 max.) | Every post    |
| `sort`    | `updated`: the last changed first; `scheduled`: the earliest planned date first, undated ones last   | `updated`     |

The answer is `{"items": [...]}`, without pages for now: the object leaves room for a cursor if a workspace ever holds too many posts. Each post gives its author (none once they deleted their account), its thread after the body, its accounts in the order of the networks of the design system: Facebook, LinkedIn, YouTube, TikTok, X, and its media in their order, each as `GET /media` gives it ([Media](media.md#routes)). The search runs `ILIKE` in Postgres, so `é` and `É` match but `e` does not find `é`; `%` and `_` match themselves.

## Calendar

`GET /calendar` lists the posts whose planned date falls in a period, whatever their status, the earliest first, then the last changed first. A draft without a date is never listed; a published post keeps the date it was planned for, the time of the request for « Publier maintenant ».

| Parameter  | Gives                                                                                                                                                 | Default       |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `from`     | Start of the period, included, with its offset: `2026-11-29T23:00:00Z`                                                                                | Required      |
| `to`       | End of the period, excluded, with its offset, 62 days after `from` at most                                                                            | Required      |
| `networks` | The networks to keep, repeated for several: `networks=facebook&networks=x`; a post going out on one of them, by one of its accounts at least, is kept | Every network |

The month view asks for its month, from midnight of its first day to midnight of the first day of the next one on the clock of the user: `2026-11-30T23:00:00Z` to `2026-12-31T23:00:00Z` for December 2026 in Paris. The week view asks for its week, from Monday midnight to the next Monday midnight: `2026-11-29T23:00:00Z` to `2026-12-06T23:00:00Z` for the week of 30 November. A moment without its offset answers 422 `timezone_aware` on `query.from` or `query.to`; an end that does not come after the start, 422 `period_order` on `query.to`; a period longer than 62 days, 422 `period_too_long` on `query.to`. The answer is that of `GET /posts`, `{"items": [...]}`.

## Rules

- **Who**: every member reads the posts of their workspace; only admins and editors write, change and delete them, a viewer gets 403 `role-not-allowed`. Any writer changes any draft of the workspace, not only theirs.
- **Isolation**: a post of another workspace answers 404 `post-not-found`, as an unknown one does; an account of another workspace in `account_ids` answers 422 `unknown_account` on that field. Each repository query filters on the workspace.
- **Which posts change**: only a draft (`draft`) or a post sent back by a review (`changes_requested`); any other answers 409 `post-not-editable`. The date alone also changes on a post that waits for a review or is scheduled, through `move` (below). The row of the post is locked (`SELECT … FOR UPDATE`) while it changes, so two changes run one after the other.
- **Values**: a title of 120 characters at most once trimmed, none when blank; a body of 63,206 characters at most, the limit of Facebook, since the limit of each network applies when the post is scheduled; a planned date with its offset, answered in UTC, which a draft keeps without being scheduled; 50 accounts at most, each counted once; a repetition, `daily` or none (`repeat_rule`), where a daily post once published comes back the next day at the same time ([Queue of jobs](queue.md#daily-posts)); a thread (`thread`) of 24 next messages at most after the body, 25 messages in all, each as long as a body, in their order, without the blank ones, which are dropped; media of the library of the workspace (`media_ids`), 4 at most, each counted once, in their order, where a media of another workspace answers 422 `unknown_media` on `media_ids`.
- **Changes**: in `PATCH`, a field left out keeps its value; a null `title`, `scheduled_at` or `repeat_rule` is cleared, while a null `body`, `account_ids`, `thread` or `media_ids` is kept. New accounts replace those of the post: the targets of the accounts kept stay as they are. A new thread replaces every old message, in its order, and an empty one makes the post a single one. New media replace the old ones, in their order, and an empty list leaves the post without.
- **Scheduling**: only a draft goes out through `schedule` or `publish-now`, whoever wrote it; any other post answers 409 `post-not-schedulable`, a post sent back by a review included. Admins and editors schedule without a review, except an editor whose posts go through a review, who gets 403 `review-required` and submits the post instead ([Reviews](#reviews)). The post needs a text, an account, texts that fit the limit of each network of its accounts, and a description for each of its images (a video needs none); `schedule` also needs a planned date ahead of now. Otherwise 422 `invalid-request` lists every issue, in this order: `no_text` on `body`, `no_account` on `account_ids`, `too_long` on `body` or `thread.<rank>` once per network, which it names with the characters beyond its limit (`"network": "x", "excess": 12`), `no_alt_text` on `media.<rank>` (from 0) for each image without description, then `no_date` or `past_date` on `scheduled_at`. Both queue one `publish_target` job per account, due at the planned date ([Queue of jobs](queue.md)); `publish-now` sets the planned date to now and the status to `scheduled`, so that the next run of the dispatcher sends it. A disconnected account cannot be taken, as an account of another workspace (422 `invalid-request`); an expired account can, and its target fails at sending until it is reconnected ([Social accounts](accounts.md#expiry-of-an-account)).
- **Moving**: `move` changes the planned date of a post in one transaction, and nothing else: the post keeps its status, its accounts and its repetition, and the next posts of a daily one follow its new time. The body gives the new date (`scheduled_at`) and the one that the user saw (`seen_scheduled_at`, as the API answered it, null for a draft without a date).
  - A draft and a post sent back by a review move for admins and editors, a post that waits for a review for admins only, a scheduled post for admins and for the editors whose post needs no review: the approval of a post covers its date.
  - A refusal changes nothing: 403 `role-not-allowed` for a viewer, 403 `post-move-admin-only` for an editor on a post to review, 403 `post-move-review-required` for an editor on a scheduled post that a review covers, 409 `post-already-sent` for a post published or being sent, 409 `post-move-failed-post` for a failed one, 409 `post-changed` when the post no longer has the date that the user saw, and 422 `past_date` on `scheduled_at` for a date that is not ahead.
  - The queued jobs of a scheduled post follow it ([Queue of jobs](queue.md#moving-a-post)). A move ends the cancelling of a decision, and a move back does not restore it. A move to the date that the post already has changes nothing.
  - Each post tells the signed-in user whether they may move it, `"move": {"allowed": false, "reason": "admin_only"}`, with the reason `role_not_allowed`, `admin_only`, `review_required`, `published`, `being_sent` or `failed`, none when they may. The operation and this field share one rule, `move_refusal` of `domain/posts.py`.
- **Back to the drafts**: `unschedule` takes a scheduled post (« Annuler la programmation ») or a failed one (« Modifier pour X ») back to the drafts, whoever wrote it; any other post answers 409 `post-not-unschedulable`. The post keeps its date, its accounts and its repetition, and its queued `publish_target` jobs leave the queue, so that scheduling it again never sends it at the old date. A job that a dispatcher runs at that moment stays, and finds a draft, which it skips ([Queue of jobs](queue.md#failed-posts)). The failed targets are pending again, with the last answer of their network; the published ones stay published, so that once scheduled again the post goes out only where it failed. Cancelling the next post of a daily series stops the series.
- **How it went on each account**: each target of a post tells its `status`, its `published_at`, the last answer of its network to a try that failed (`network_answer`, kept until it is published, none for an error of Fanal), and its tries since the post last went out or was sent again (`attempts`, `first_attempt_at`, `last_attempt_at`), as the failure screen of the PublishFailed mockup shows them ([Queue of jobs](queue.md#publishing-a-target)). Going back to the drafts and sending again start the tries of the targets not yet published over.
- **Sending again**: `retry` (« Réessayer tel quel ») sends a failed post again as it is: its failed targets are pending again, with the last answer of their network, and get one `publish_target` job each, due at once; the published ones are never sent again. The post becomes `scheduled` until the queue settles it, and keeps its date. Its content is not checked again, since it went out as it is on its other accounts. A post that has not failed, or whose failed accounts were all removed since, answers 409 `post-not-retryable`.
- **Limits of the networks** (`domain/networks.py`, from the Main mockup): Facebook 63,206 characters, LinkedIn 3,000, YouTube 5,000, TikTok 2,200, X 280. A character is a code point, so an emoji of two code points counts 2. On X, each `http://` or `https://` link counts 23 characters, up to the next blank; a bare `maisonlumen.fr` counts in full.
- **Hashtags**: `GET /hashtags` counts, for every member, the posts of the workspace that use each hashtag, in their text or their thread, whatever their status; each post counts once per hashtag. A hashtag is a `#` then a word that holds a letter (letters, digits and `_`, accents included), which no letter, digit, `#`, `&` or `/` touches before: `#verresoufflé` counts, while `C#`, `#2026`, `&#38;` and the anchor of a link (`/#contact`) do not. Its case does not count, and the spelling that most posts use is returned. The most used come first, then in alphabetical order, up to `limit` (20 by default, from 1 to 100, 422 `invalid-request` otherwise). The rule lives in `domain/hashtags.py`.
- **Mentions**: `GET /mentions?q=…&limit=…` searches, for every member, the accounts that a post
  may mention: those whose name or handle holds `q` (`@` included or not, up to 100 characters),
  whatever their case and accents, in the order of the directory, up to `limit` (20 by default,
  from 1 to 100, 422 `invalid-request` otherwise); all of them for a blank `q`. The directory is
  that of the Simulator (`adapters/publishers/simulator_mentions.py`): the four accounts of the
  Main mockup, two on X and two on LinkedIn, behind the `MentionDirectory` port, until the real
  connectors give theirs. The rule lives in `domain/mentions.py`.
- **Accounts**: `GET /accounts` lists the accounts of the workspace for every member, in the order of the networks then by name, with their status (`connected`, `expired`) and their settings, without their tokens nor the disconnected accounts. Each one tells its posts published since the start of the month (`published_this_month`) and its scheduled posts (`scheduled`): see [Social accounts](accounts.md#activity-of-an-account).
- **Deletion**: the database deletes the thread, the targets, the media links and the reviews of the post with it (`ON DELETE CASCADE`); the media stay in the library of the workspace.

On X, the messages of a thread go out one after the other; on Facebook and LinkedIn, the first one goes out and the next ones become comments (Thread mockup). Each message must fit the limit of every network of the post: an issue names its message, `thread.0` for the first next one.

The text of a post goes out with the signature of each account (`settings.signature`, [Accounts](accounts.md#settings-of-an-account), T17i): the text without the spaces and line breaks at its end, a blank line, then the signature (`domain/social_accounts.py`, `sign`). The signature counts in the limit of the network of the account; on a network of several accounts, the text fits with each one. The next messages of a thread go out unsigned. The post keeps its text unsigned: the queue signs it for each account when it publishes it ([Queue of jobs](queue.md#publishing-a-target)), so a signature changed meanwhile goes out.

## Reviews

An admin ticks « validation requise » for an editor ([Team](team.md)): the posts of that editor then go out only once an admin approves them (Review mockup). The session tells it in `workspace.requires_review` ([Authentication](authentication.md#routes)), so that the editor offers « Soumettre » instead of « Programmer ».

An account may ask it too (`settings.requires_review`, [Accounts](accounts.md#settings-of-an-account), T17g): a post of an editor that goes out on such an account, among others or alone, goes through a review, even when the posts of that editor do not. A post sent back by a review goes through one again, whatever its accounts are now. The posts of an admin never do (`domain/workspaces.py`, `post_review_required`). The targets of a stored post tell whether their account asks it (`StoredTarget.requires_review`, read from the settings of the account).

| Status              | Comes from                                     | Goes to                                                            |
| ------------------- | ---------------------------------------------- | ------------------------------------------------------------------ |
| `draft`             | A new post, or a post taken back to the drafts | `pending_review` by `submit`                                       |
| `pending_review`    | `submit`                                       | `scheduled` by `approve`, `changes_requested` by `request-changes` |
| `changes_requested` | `request-changes`                              | `pending_review` by `submit`, once changed or not                  |

`cancel-decision` takes a `scheduled` or `changes_requested` post back to `pending_review`, while the decision that gave that status can still be cancelled (below).

- **Submitting**: only an editor whose post goes through a review submits it; an admin, or an editor on a draft that needs none, answers 409 `review-not-required`, since they schedule themselves, and a viewer 403 `role-not-allowed`. Any such editor submits any draft of the workspace, or a post sent back by a review; any other post answers 409 `post-not-submittable`. `schedule` and `publish-now` answer 403 `review-required` to an editor whose post goes through a review. The post is checked as `schedule` checks it, a planned date ahead of now included, and answers the same 422 `invalid-request` otherwise. It keeps its date, and no job is queued: the post goes out only once approved.
- **Deciding**: only an admin approves or asks for changes; any other member answers 403 `role-not-allowed`. A post that waits for no review answers 409 `post-not-pending-review`. `approve` checks the post again, as `schedule` does: when its date has passed meanwhile, it answers 422 `past_date` on `scheduled_at` and nothing changes, so the admin asks for changes. Approved, the post is `scheduled` and gets its `publish_target` jobs, due at its date. `approve` takes an optional body, `{"comment": "…"}`, 2,000 characters at most, kept trimmed, a blank one counting as none, for the Review mockup that offers a comment « Facultatif pour valider ». `request-changes` takes a `comment`, 2,000 characters at most, kept trimmed; a blank one answers 422 `blank_comment` on `comment`. The post becomes `changes_requested`, which the author changes, then submits again.
- **Cancelling**: `POST /posts/{post_id}/cancel-decision`, without a body, is « Annuler ma décision » of the Review mockup. Only the admin who took the last decision of the post cancels it, while the post stays as the decision left it: in the status it gave, never changed since (`domain/posts.py`, `can_cancel_decision`), and, once approved, before its planned date. Otherwise it answers 409 `decision-not-cancellable`: no decision, the decision of another admin or of a deleted account, a post sent back that its author changed or submitted again, an approved post unscheduled, scheduled again, moved to another date, or at its date. The post waits for a review again, with its date; the decision leaves its history, the `publish_target` jobs of an approved post leave the queue, and so does the e-mail of the decision, unless it was sent already. The admin then decides again.
- **E-mails**: the member who submitted the post last, or its author when no submission was kept, receives the decision by e-mail, the comment included, unless they are the admin who decides, they left the workspace or deleted their account. Texts in [E-mails](#e-mails-of-the-reviews).
- **History**: `GET /posts/{post_id}/history` gives, for every member, viewers included, `{"items": [...], "can_cancel_decision": false}`, the latest event first: each `submitted`, `approved` and `changes_requested`, with its comment, then `created`, the writing of the draft. Each event names its `member`, none for a member who deleted their account, and its time (`at`). `can_cancel_decision` tells whether the caller may cancel the last decision now, by the rule of the cancelling above (`application/posts/decisions.py`, shared with `cancel-decision`): the Review screen shows « Annuler ma décision » only then. The submissions live in the `submissions` table, the decisions in `reviews`; both go with their post when it is deleted.

### E-mails of the reviews

The member who submitted the post receives « Votre publication est validée », with the comment of the admin when there is one, or « Des modifications sont demandées sur votre publication », with the comment quoted. Both link to the post in the editor, `/publier/{post_id}`. Texts and layout in [E-mails](emails.md).

## Code

| Layer     | Files                                                                                                                                                                                                                                                                                                                                                                   |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain    | `domain/posts.py` (statuses, limits, `is_editable`, `move_refusal`), `domain/networks.py` (limits of the networks), `domain/publishing.py` (what a post needs to go out), `domain/hashtags.py` (the hashtags of a text and their ranking), `domain/mentions.py` (the search of the accounts to mention), `domain/workspaces.py` (`can_write_posts`, `can_review_posts`) |
| Use cases | `application/posts/`: one file per action, ports in `ports.py`, refusals in `errors.py`; `application/accounts/list_accounts.py`                                                                                                                                                                                                                                        |
| Database  | `adapters/database/repositories/posts.py`, `adapters/database/repositories/social_accounts.py`                                                                                                                                                                                                                                                                          |
| HTTP      | `api/posts/` and `api/accounts/`: routes, bodies, services and problems                                                                                                                                                                                                                                                                                                 |
| Tests     | `tests/application/posts/` and `tests/application/accounts/` on in-memory doubles; `tests/api/posts/` and `tests/api/accounts/` on the same; `tests/adapters/database/test_posts.py`, `test_social_accounts.py` and `tests/api/posts/test_database.py` on Postgres, isolation included                                                                                  |

## Web app

The Drafts screen (`/brouillons`) lists the posts whose status is `draft` or `changes_requested`,
a post that a review sent back to its author, tagged « Modifications demandées », through
`draftsQueryOptions` of `apps/web/src/api/posts.ts`. The loader of the route reads the first list;
a new search waits 300 ms after the last key, and keeps the current list on screen, dimmed, until
the API answers. The count of the sidebar shares the cache of that list (`useDraftCount`), so a
deletion updates both. Viewers read the drafts without the buttons that change them.

### Calendar

The month view of the calendar (`/calendrier`, Calendar mockup) shows the month of `?jour=`, or
the current one on the clock of the user: its title, « Décembre 2026 », the arrows of the previous
and next months around « Aujourd’hui », the switch to the week view, which keeps the day
(`?vue=semaine&jour=2026-12-03`), and « Nouvelle publication » for admins and editors. Under them come one filter per network, then the grid from Monday to Sunday,
in whole weeks, with the counters and « À venir » on its right. When the page has no room for the
760 px of the grid beside the 320 px of the summary, the summary goes under the grid, which
scrolls sideways on a narrower screen and takes the focus to scroll by keyboard.

- **Reading**: one `GET /calendar` per month ([Calendar](#calendar)). The month on screen stays,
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
  beside its link ([below](#moving-a-post-from-the-calendar)).
- No network filter, counters nor « À venir »: the page shows every post of the month, whatever
  the filters chosen on a wider screen.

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
  [Editor](#editor)) over the calendar, with the post on each of its accounts at its planned
  moment, the thread note of X, and « Retour au calendrier » in place of « Retour à l’édition »,
  without a primary action. Escape closes it too, and the focus goes back to the button.
- **« Dupliquer »**, for admins and editors, whatever the state of the post: one `POST /posts`
  saves a new draft of the user with the title, the text, the thread, the accounts and the media
  of the post, without its planned date nor its repetition, then the editor opens the copy
  (`/publier/<new id>`). The button waits while the copy saves; a failure shows « Impossible
  d’enregistrer le brouillon. » with « Réessayer », and the calendar stays.

#### Moving a post from the calendar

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

#### Dragging a post in the month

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

#### Dragging a post in the week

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

#### Dragging a post with a finger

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

### Editor

The editor (`/publier` for a new post, `/publier/$postId` for a saved one) follows the Main
mockup: the accounts the post goes out on, one text with a counter per chosen network,
« Programmation » with its three modes, and a preview per network, which tells a text too long for
the network shown and when the post goes out.

- **Titles** (`utils/title.ts`, `constants/titles.ts`): the page and the browser tab say what the
  editor shows, « Nouvelle publication » and « Fanal, nouvelle publication » for a new post,
  « Modifier le brouillon » and « Fanal, modifier le brouillon » for a saved post that the user may
  change, « Publication » and « Fanal, publication » for one read without changing it. The
  breadcrumb of a desktop ends with the title of the page.
- **Counting**: `countCharacters` counts code points, and on X each `http(s)` link as 23, as the
  API does (`domain/networks.py`); the limits come from `NETWORKS` of `@fanal/ui`.
- **Usual slots**: in « Programmer », the slots of the chosen accounts (`utils/slots.ts`,
  `getUsualSlots`, sorted, each once) show under the date and the time as the MobileCompose mockup
  writes them, « Créneaux habituels : 09 h 30, 12 h 00, 18 h 00 », and the « Heure » field offers
  them first through a `datalist`, which the browsers that support it show as suggestions.
- **Signature** ([Rules](#rules)): `utils/signature.ts` signs the text as the API does
  (`signText`). The counter of each network, the checks before sending and the first message of
  the thread on X count the signatures of the chosen accounts (`countSignedCharacters`, the
  longest one on a network of several accounts); the preview of an account ends its text with its
  signature. The text area keeps the text unsigned.
- **Draft in progress**: a Zustand store (`features/compose/store/`), persisted in the
  `sessionStorage` of the tab under `fanal-compose-draft` (version 2: an older draft is dropped).
  It holds the owner, the id of the saved post, the text, the accounts, the mode, the planned day
  and time on the clock of the user, the repetition, and two revisions, the one typed and the one
  saved. A change of screen keeps an unsaved text; a sign-out forgets it, and another user starts
  afresh.
- **Autosave** (`useAutosaveDraft`): one second after the last change of the text, the accounts,
  the planned date or the repetition, the draft is written, `POST /posts` the first time, then
  `PATCH /posts/{post_id}`. The planned day and time go out in UTC, converted from the time zone
  of the user (`fromZonedDateTime` of `utils/timeZones.ts`); the mode is not sent, the API does
  not keep it. The writes share one mutation
  scope, so they run one after the other and never create the draft twice. Once created, the
  draft takes the address of its post. A failure shows a toast with « Réessayer », and the next
  change tries again.
- **Programmation** (`ScheduleCard`): « Publier maintenant », « Programmer » (the default) or
  « Brouillon ». « Programmer » shows the date, the time (09:00 by default), the time zone of the
  profile with its offset on the chosen date, and « Répéter cette publication chaque jour ». A
  sentence sums up when and on how many accounts the post goes out. The primary button of the page
  follows the mode.
- **Review** ([Reviews](#reviews)): `useRequiresReview` applies the rule of the API
  (`hooks/useRequiresReview/utils.ts`, `isReviewRequired`) to `workspace.requires_review` and the
  role of the session, the accounts chosen and whether a review sent the post back: an editor who
  picks the Facebook page of the demo, which asks a review, sees the button change at once. For
  such a post, « Programmation » leaves out « Publier maintenant » (a mode chosen before becomes
  « Programmer »), and the primary button, in the page and the full preview, reads
  « Soumettre pour validation »: it checks the post as « Programmer » does, then sends
  `POST /posts/{post_id}/submit` and opens « Publication soumise », the card of the post « À
  valider », « Voir dans le calendrier » and « Nouvelle publication ». A post sent back by a review
  shows, above the cards, the latest request of changes, read from
  `GET /posts/{post_id}/history` (`useRequestedChanges`), on the danger tint of the ScreenTexts
  mockup (`RequestedChangesNotice`): « Modifications demandées par Camille Roux », then the
  comment in a quote, as written. `StatusPill` of the kit learns « À valider », on `signal`, and
  « Modifications demandées », on `dangerTint`, from the Review mockup.
- **Sending** (`usePublishPost`): « Programmer » and « Publier maintenant » first check what the
  post lacks, as the API does: an account, a text, a text that fits each network and, to
  schedule, a date ahead of now. Each issue shows under its field, and the focus moves to the
  first one (`useFocusFirstIssue`). Then the draft is saved at once and sent with
  `POST /posts/{post_id}/schedule` or `/publish-now`; a 422 of the API shows the same way, another
  failure shows a toast with « Réessayer ». Once sent, the draft in progress is forgotten: a new
  post starts afresh, a saved one shows read-only as it left the drafts. The dialog of the
  Scheduled or Published mockup follows (`SentDialog`), with « Voir dans le calendrier » or
  « Voir les statistiques », and « Nouvelle publication ». « Publier maintenant » schedules the
  post for the time of the request: the next run of the dispatcher sends it.
- **« Annuler la programmation »**, on the left of the Scheduled dialog, takes the post back to
  the drafts (`POST /posts/{post_id}/unschedule`, `useScheduleSwitch`). The dialog becomes
  « Remise en brouillon », under a pencil, with a dashed card, the status « Brouillon »,
  « Reprogrammer » and « Voir les brouillons ». « Reprogrammer » schedules it again at its date
  (`POST /posts/{post_id}/schedule`). The button keeps the focus from one state to the other. Each
  switch updates the post in the cache and reads the lists again. Since the page behind the dialog
  is inert, a failure shows in the dialog rather than in a toast: a refusal (409 or 422, such as a
  post that went out or a date that has passed) says why, another failure asks to try again.
- **Failure screen** (`FailedPostDialog`, from the PublishFailed mockup): `/publier/$postId` on a
  failed post, the link of the e-mail of a failure, opens it over the editor (`useFailureScreen`).
  A badge tells on how many networks the post did not go out, the title names them, and the line
  under it names the post and its planned date. Each account shows how it went: « Publiée à
  10 h 00 » and « En ligne », or its tries and « Échec », with the answer of its network when it
  gave one. Under the list, « Fanal a fait 5 tentatives entre 10 h 00 et 10 h 21, puis s’est
  arrêté pour éviter un envoi en double. » sums up the tries of the failed accounts. An account of
  X goes by its handle, « X · @maisonlumen », in this dialog and in the Published one.
  « Réessayer tel quel » sends the post again (`POST /posts/{post_id}/retry`,
  `useFailedPostActions`): « Nouvel essai en cours » shows while the queue tries it, the post being
  read again every 5 seconds, then « Tout est en ligne » with « Publiée partout », each account
  that just went out « Publiée à l’instant », and « Retour au tableau de bord ». « Modifier pour
  X » takes it back to the drafts (`POST /posts/{post_id}/unschedule`) and closes the dialog: the
  editor shows the post as an editable draft, at its date. Closing the dialog opens the dashboard.
  A failure shows in the dialog, a refusal (409 or 422) apart from the others.
- **« Enregistrer le brouillon »**, the button of the draft mode, saves at once, then opens the
  drafts with the toast « Brouillon enregistré ».
- **Resuming**: `/publier/$postId` loads the post and the accounts before it shows. An address
  that names no post, gone, of another workspace or mistyped (404 or 422), shows the not found
  page. Viewers, and a post out of `draft` and `changes_requested`, show read-only, without the
  button. A viewer who opens `/publier`, which creates a post, meets the access denied screen
  instead (`docs/team.md`, « Web app »).
- **Full preview** (`FullPreview`, from the FullPreview mockup): « Aperçu plein écran » opens, over
  the whole window, one column per network of the post, for a computer or a phone. Each column
  shows the count of the text, the post cut after the lines the network shows on that device,
  followed by « … voir plus » once cut (`useIsTextCut` measures it), and a note on how the network
  shows the text (`getNetworkNote`). « Retour à l’édition » and Escape go back to the editor; the
  primary action of the mode closes the preview, then runs as in the editor. The post itself is
  `PreviewPost`, shared with the preview card.
- **Tablet** (TabletCompose mockup, 768 to 1199 px): the header has no breadcrumb, and the choice
  « Écrire » or « Aperçu », a group named « Vue de l’éditeur », takes the place of « Aperçu plein
  écran ». « Aperçu » shows the preview card in place of « Contenu » and « Fil de publications »,
  centered and 480 px wide at most, between the accounts and « Programmation ». The page has no
  column on the right: no preview card next to the text, no tip. The primary button first goes back
  to « Écrire », where the text and the thread can tell what they lack. Wider than a tablet, the
  editor of a computer comes back.
- **Phone** (MobileCompose mockup, below 768 px): the editor fills the screen without the tab bar
  (`AppLayout` leaves it out of `/publier` and `/publier/…` for admins and editors; a viewer keeps it to leave the access denied page). Its header, at the top while the page
  scrolls (`PhoneHeader`), holds « Annuler », which leads to the dashboard, the title, and
  « Aperçu », a toggle button that shows the preview card in place of « Contenu » and « Fil de
  publications ». The account chips scroll on one row. The primary button waits in a bar at the
  bottom (`PhoneActionBar`); in « Programmer », it tells the number of accounts, « Programmer sur 3
  comptes » (`getPhonePrimaryLabel`), and it first goes back to the text, as on a tablet. A viewer has no bar. « Programmation » is a button there (`PhoneSchedule`), which tells the planned date, « Jeudi 10 déc. à 09 h 30 », « Date à choisir » without a full one, or the mode chosen, and opens the « Quand publier ? » panel at the bottom of the screen: the fields of « Programmation » (`ScheduleFields`, shared with the card of a computer) and « Valider l’horaire », which closes it. A missing date shows under the button, which takes the focus. The dialog that follows the sending takes the whole screen.

- **Toolbar of the text** (`TextToolbar`, in `ContentCard`): « Insérer un emoji » opens the twelve
  frequent emojis of the mockup, « Insérer un lien » a field for the address of a link, with the
  note on how X counts links. The choice is inserted at the cursor, in place of the selection,
  separated by a space from a word that touches it (`insertToken`); the focus then goes back to
  the text, after the token (`useTextInsertion`). Escape and « Annuler » close a panel and give the
  focus back to its button. Bold, italic and underline stay unavailable, since the networks
  publish plain text (Adam's choice): `aria-disabled` keeps them in the tab order, and their
  `title` tells why on hover and to screen readers. « Ajouter un hashtag » opens the six hashtags
  that the team uses the most (`HashtagPanel`, `GET /hashtags?limit=6`, read again at each
  opening), each with its number of posts, « #artisanat · 24 »; one is inserted at the cursor like
  an emoji. An empty list or a failed read says so, the latter with « Réessayer ». « Mentionner un
  compte » opens « Rechercher un compte à mentionner » (`MentionPanel`, `GET /mentions?limit=6`),
  focused, with « Nom ou @pseudo »: each change of the search reads the accounts again, which stay
  shown while the next ones load, each with its initials, its name and « @villedelyon · X ». One
  is inserted at the cursor by its handle; « Aucun compte trouvé. » answers an empty search, and a
  failed read offers « Réessayer ». A locked text shows no toolbar.
- **Thread** (`ThreadCard`, `ThreadDialog`, Main and Thread mockups): « Fil de publications » lists
  the text and each reply with its rank and its count on X, under « 3 messages enchaînés, publiés en
  fil sur X ». « Modifier le fil », or « Créer un fil » for a single post, opens the « Créer un fil »
  dialog on a copy of the draft: each message with a gauge of its count on X, « Ajouter une
  réponse » up to 25 messages, « Retirer » for a reply, « Monter » and « Descendre » to move a
  message, the text included, with the focus kept on the message moved. The footer tells how many
  messages the thread holds, or how many are too long for X. « Insérer le fil » writes the text and
  the replies that hold something in the draft as one change (`changeThread`), which the autosave
  sends; « Annuler », « Fermer » and Escape drop the changes. A reply too long for a network of the
  post stops the sending under the card (« 1 message trop long pour X »), and the full preview tells
  on X that the thread goes out right after the text. A locked post shows its thread without the
  button, and no card without one.

### Review screen

`/validation?publication=<id>` follows the Review mockup (`features/review/`). The route reads the
post and its history before the screen shows; an id of no post of the workspace shows the not
found page, and anything but a post id the list of the posts to review (T16d).

- **Head** (`ReviewHeader`): « Tableau de bord » back to the dashboard, the name of the post with
  its status, and « Soumise par Hugo Martin hier à 17 h 42 · prévue le jeudi 10 décembre à
  09 h 30 »: the latest submission of the history, then the planned date, on the clock of the user.
- **Post** (`SubmittedPost`): its networks (`components/NetworkList`, shared with the week of the
  calendar), its text, its first media, the count of the text on each network, and « Voir l’aperçu
  par réseau », which opens the full preview of the editor (`components/PostPreview`, shared with
  the calendar) with « Retour aux publications à valider ».
- **Decision** (`DecisionCard`, `useReviewDecision`), for an admin (`useCanReviewPosts`) on a post
  that waits: « Commentaire pour Hugo », the first name of who submitted it last, or of its author;
  « Valider et programmer » sends `POST /posts/{post_id}/approve` with the comment, « Demander des
  modifications » asks for a comment first (« Expliquez à Hugo ce qu’il faut changer. », the focus
  on the box), then sends `request-changes`. Once decided, the card tells « Publication validée »
  or « Modifications demandées » with what happens next and « Retour au tableau de bord », its
  title focused; the post of the cache is the one the API answers, and the lists, the calendar
  and the history read the API again. A post decided meanwhile by another admin, one whose date
  passed or that cannot go out as it is reads the API again under a toast that tells why; when the
  API cannot be reached, a toast offers « Réessayer ».
- **Cancelling** (`DecisionCard`, `useCancelDecision`, ReviewUndo mockup): once decided, the
  admin reads « Annuler ma décision » under the link to the dashboard while the history says
  `can_cancel_decision`, right after the decision or on a screen opened again later, which then
  shows the decision of the history (`getCancellableVerdict`) unless the post waits again. It sends `POST /posts/{post_id}/cancel-decision` and reads
  « Annulation… » meanwhile. Once cancelled, the post of the cache is the one the API answers, the
  status reads « À valider », the toast « Décision annulée : la publication est de nouveau à
  valider. » shows, a new card « Votre décision » comes back empty with its title focused, and the
  lists, the count of the navigation and the history read the API again. A 409
  `decision-not-cancellable` reads the post again, then « Trop tard pour annuler » tells why
  (`utils/cancel.ts`): an approved post whose date passed « est partie le jeudi 10 décembre à
  09 h 30 », with « Voir la publication »; a post sent back « Hugo Martin a déjà repris la
  publication. »; anything else « La publication a changé depuis votre décision. », both with
  « Retour au tableau de bord ». When the API cannot be reached, a toast offers « Réessayer ». The
  dashboard has no « De retour » label: the API keeps no trace of a cancelled decision.
- **History** (`HistoryCard`): each event, the latest first, « Hugo Martin a soumis la publication
  · hier 17 h 42 », within a minute « à l’instant », an older day « lundi 30 nov. ».
- A member who is not an admin, or a post that waits for no review, shows the post and its
  history without the decision.

### Posts to review

`/validation` without a post lists the posts that wait for a review (`pendingPostsQueryOptions`,
`GET /posts?status=pending_review&sort=scheduled`), the soonest planned first, in a grid of cards
of 340 px at least (`PendingReviewsPage`). Each card (`PendingPostCard`) follows the « À valider »
card of the Dashboard mockup: the initials of the author, the name of the post, « Hugo Martin ·
prévue le 10 déc. sur 3 comptes » (the network of an only account: « sur YouTube »), then
« Valider » and « Relire », which both name the post to screen readers. « Valider », for an admin,
approves the post without a comment (`useReviewDecision`, shared with the Review screen): the card
goes away, a toast says « Publication validée », the focus goes back to the title, and the list
and its count read the API again; a refusal shows as on the Review screen. « Relire » opens the
Review screen of the post. Above the list, « 2 publications », « 1 publication » or « Aucune »;
without a post, « Tout est validé. Rien en attente. » in a dashed box.

The sidebar of an admin leads to the page with « Publications à valider », the entry of the
MobileMenu mockup, after « Brouillons », with the number of posts to review
(`usePendingReviewCount`, which shares the cache of the list). The Sidebar mockup has no such
entry; the phone menu has it too ([Navigation](navigation.md#phone-menu)), and the tablet rail as
« À valider ».

| Part       | Files                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Client     | `api/hashtags.ts`: `listHashtags`, `hashtagsQueryOptions`; `api/mentions.ts`: `searchMentions`, `mentionsQueryOptions`; `api/posts.ts`: `listPosts`, `postsQueryOptions`, `draftsQueryOptions`, `deletePost`, `getPost`, `postQueryOptions`, `isMissingPostError`, `createPost`, `updatePost`, `schedulePost`, `unschedulePost`, `retryPost`, `publishPostNow`, `movePost`; `api/reviews.ts`: `submitPost`, `approvePost`, `requestPostChanges`, `cancelPostDecision`, `getPostHistory`, `postHistoryQueryOptions`, `pendingPostsQueryOptions`; `api/calendar.ts`: `listCalendar`, `calendarQueryOptions`, under the key of the posts so that a change of a post reads the calendar again; `api/accounts.ts`: `listAccounts`, `accountsQueryOptions`                                                                                                                                                                                                                                                                                                                                                                                                       |
| Editor     | `features/compose/`: `ComposePage/` with its cards, `TextToolbar`, `PreviewPost`, `FullPreview`, `SentDialog` and its `useScheduleSwitch`, `FailedPostDialog` and its `useFailedPostActions`, `useFailureScreen`, `useComposeDraft`, `useAutosaveDraft`, `usePublishPost`, `useRequestedChanges` and `useFocusFirstIssue`; the store in `store/`, texts in `constants/texts.ts` and `constants/review.ts`, the review in `utils/review.ts`, `hooks/useRequiresReview/` at the root, counting, insertion, saving, scheduling, checks, notes and the failure screen in `utils/`; time zones in `utils/timeZones.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Calendar   | `features/calendar/`: `CalendarRoute`, `components/CalendarHeader`, `CalendarPage/` with `NetworkFilters`, `MonthGrid` and `MonthSummary`, and `TabletMonth` and `DayPanel` for a tablet, `PhoneCalendar/` with `WeekStrip` for a phone, `components/DayEntries` shared by both, `WeekPage/` with `WeekGrid` and `PostDetail`, `components/NetworkList` and `components/PostPreview` shared with the Review screen, `useHiddenNetworks`, `useDuplicatePost`, `components/MoveDialog` with `useMoveOpening`, `useMovePost` and `useFocusMovedPost`, `useMonthDrag` and `useWeekDrag` over `usePostDrag`, with `usePointerDrag`, `useArrowHold`, `useTurnedPage`, `usePendingMoves`, `useSettledPost`, `components/HeldEvent`, `components/HeldCard` and `components/MoveAnnouncer` for the drag, `components/UnscheduleDialog` with `useUnschedulePost`, the days in `utils/days.ts`, the month in `utils/month.ts`, the week in `utils/week.ts`, `utils/weekLayout.ts` and `utils/weekDrag.ts`, the posts in `utils/entries.ts` and `utils/selectedDay.ts`, the copy in `utils/duplicate.ts`; `utils/posts.ts`: `namePost`, shared with the failure screen |
| Review     | `features/review/`: `ReviewRoute`, `ReviewPage/` with `ReviewHeader`, `SubmittedPost`, `DecisionCard` and `HistoryCard`, `PendingReviewsPage/` with `PendingPostCard`, `hooks/useReviewDecision/` shared by both, `hooks/useCancelDecision/` for « Annuler ma décision »; texts in `constants/texts.ts`, dates in `utils/dates.ts`, history and submission in `utils/history.ts`, outcomes of a decision in `utils/decision.ts`, the refusal of a cancellation in `utils/cancel.ts`, the posts to review in `utils/pending.ts`; `hooks/useCanReviewPosts/` and `router/utils/review.ts` at the root                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Drafts     | `features/drafts/DraftsPage/`: toolbar, card, delete dialog, `useDraftFilters`, `useDeleteDraft`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Texts      | `features/drafts/constants/texts.ts`, `features/calendar/constants/texts.ts`, dates and labels in `features/drafts/utils/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Navigation | `components/AppLayout/hooks/useDraftCount/`, `components/AppLayout/hooks/usePendingReviewCount/`, the entries of an admin in `components/AppLayout/Sidebar/utils.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Mocks      | `mocks/hashtags/`: the six hashtags of the Main mockup, whatever the posts of the mocks; `mocks/mentions/`: `GET /mentions` on the four accounts of the Main mockup, searched as the API does; `mocks/posts/`: the four drafts of the Drafts mockup, a scheduled post and the failed post of the PublishFailed mockup, the other posts of the Calendar mockup as the demo of the API writes them, with the `GET`, `POST`, `PATCH` and `DELETE` routes, `schedule`, `publish-now`, `unschedule` and `retry`, which publishes at once (`sending.ts`), and `GET /calendar` (`calendar.ts`); `mocks/reviews/`: `submit` for an editor whose posts go through a review, `approve`, `request-changes` and `cancel-decision` for an admin, and `GET /posts/{post_id}/history` with `can_cancel_decision`, where the posts that wait were submitted by their author; `mocks/accounts/`: the five accounts of the Main mockup                                                                                                                                                                                                                                       |
| Journey    | `e2e/move.spec.ts`: a post moved from the week, a tablet and a phone; `e2e/drag.spec.ts`: a post dragged in the month; `e2e/week-drag.spec.ts`: a post dragged in the week; `e2e/touch-drag.spec.ts`: a post dragged with a finger on a tablet and a phone; `e2e/drafts.spec.ts`, on the real API: the drafts, then a draft written in the editor, refused by « Programmer » without an account                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

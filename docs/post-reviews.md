# How is a post submitted, approved or sent back?

## Rules of the API

An admin ticks « validation requise » for an editor ([Team](team.md)): the posts of that editor then go out only once an admin approves them (Review mockup). The session tells it in `workspace.requires_review` ([Authentication](authentication.md#routes)), so that the editor offers « Soumettre » instead of « Programmer ».

An account may ask it too (`settings.requires_review`, [Accounts](accounts.md#settings-of-an-account)): a post of an editor that goes out on such an account, among others or alone, goes through a review, even when the posts of that editor do not. A post sent back by a review goes through one again, whatever its accounts are now. The posts of an admin never do (`domain/workspaces.py`, `post_review_required`). The targets of a stored post tell whether their account asks it (`StoredTarget.requires_review`, read from the settings of the account).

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

## E-mails of the reviews

The member who submitted the post receives « Votre publication est validée », with the comment of the admin when there is one, or « Des modifications sont demandées sur votre publication », with the comment quoted. Both link to the post in the editor, `/publier/{post_id}`. Texts and layout in [E-mails](emails.md).

## Review screen

`/validation?publication=<id>` follows the Review mockup (`features/review/`). The route reads the
post and its history before the screen shows; an id of no post of the workspace shows the not
found page, and anything but a post id the list of the posts to review ([Posts to review](posts-to-review.md)).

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

## Code

In `apps/web/src/`, and `apps/web/e2e/` for the journeys:

- **Review**: `features/review/`: `ReviewRoute`, `ReviewPage/` with `ReviewHeader`, `SubmittedPost`, `DecisionCard` and `HistoryCard`, `PendingReviewsPage/` with `PendingPostCard`, `hooks/useReviewDecision/` shared by both, `hooks/useCancelDecision/` for « Annuler ma décision »; texts in `constants/texts.ts`, dates in `utils/dates.ts`, history and submission in `utils/history.ts`, outcomes of a decision in `utils/decision.ts`, the refusal of a cancellation in `utils/cancel.ts`, the posts to review in `utils/pending.ts`; `hooks/useCanReviewPosts/` and `router/utils/review.ts` at the root

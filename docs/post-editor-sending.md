# How is a post saved, scheduled, sent or resumed in the editor?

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
- **Review** ([Reviews](post-reviews.md)): `useRequiresReview` applies the rule of the API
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

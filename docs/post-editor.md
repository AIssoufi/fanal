# How is a post written in the editor?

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
- **Signature** ([Rules](post-rules.md)): `utils/signature.ts` signs the text as the API does
  (`signText`). The counter of each network, the checks before sending and the first message of
  the thread on X count the signatures of the chosen accounts (`countSignedCharacters`, the
  longest one on a network of several accounts); the preview of an account ends its text with its
  signature. The text area keeps the text unsigned.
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

## Code

In `apps/web/src/`, and `apps/web/e2e/` for the journeys:

- **Editor**: `features/compose/`: `ComposePage/` with its cards, `TextToolbar`, `PreviewPost`, `FullPreview`, `SentDialog` and its `useScheduleSwitch`, `FailedPostDialog` and its `useFailedPostActions`, `useFailureScreen`, `useComposeDraft`, `useAutosaveDraft`, `usePublishPost`, `useRequestedChanges` and `useFocusFirstIssue`; the store in `store/`, texts in `constants/texts.ts` and `constants/review.ts`, the review in `utils/review.ts`, `hooks/useRequiresReview/` at the root, counting, insertion, saving, scheduling, checks, notes and the failure screen in `utils/`; time zones in `utils/timeZones.ts`

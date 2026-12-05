# Team

The team of a workspace is its members, each with a role: an admin manages the team and the accounts, an editor writes posts, a viewer reads. An admin invites a person by e-mail; the link of the e-mail lets them join the workspace, with a new account or the one they have. A viewer may ask an admin for the editor role.

## Routes

| Route                              | Does                                                               | Answers                      |
| ---------------------------------- | ------------------------------------------------------------------ | ---------------------------- |
| `GET /members`                     | Lists the members of the workspace, in the order they joined it    | 200, 401, 403                |
| `PATCH /members/{user_id}`         | Changes the role of a member, or whether their posts need a review | 200, 401, 403, 404, 409, 422 |
| `POST /invitations`                | Invites an address with a role, and sends it the link by e-mail    | 201, 401, 403, 409, 422      |
| `GET /invitations/{token}`         | Tells what the page of the link shows, without a session           | 200, 404, 422                |
| `POST /invitations/{token}/accept` | Joins the workspace with a new account or the one of the address   | 200, 401, 404, 409, 422, 429 |
| `POST /access-requests`            | Sends the request of a viewer for the editor role to an admin      | 202, 401, 403, 409, 429      |

The `/members` routes, `POST /invitations` and `POST /access-requests` read the access token in `Authorization: Bearer`, as the `/me` routes do ([Authentication](authentication.md#routes)), and work on the first workspace of the user. Every member reads the team, viewers included; changing a member and inviting one is for the admins, an editor or a viewer gets 403 (`role-not-allowed`). A member of another workspace answers 404. Without a database, every route answers 503.

Each member gives its `user_id`, `name`, `email`, `role` (`admin`, `editor` or `viewer`), `requires_review` and `joined_at`.

## Roles and review

`PATCH /members/{user_id}` with `{"role": "editor", "requires_review": true}` changes either field; one left out keeps its value. Only the posts of an editor go through a review (« Faire valider ses publications avant envoi », T16): for an admin or a viewer, the API keeps `requires_review` at `false`, whatever the body asks. A member who becomes an editor again keeps their earlier choice only if the body gives none.

The workspace keeps at least one admin. Demoting the last one, themselves included, answers 409 `last-admin`; the admins are counted under a lock, so two admins who demote each other at the same time cannot both succeed.

A member whose role changes receives an e-mail through the queue, unless they changed it themselves; a change of the review alone sends none:

```
Objet : Votre rôle sur Fanal a changé

Bonjour Inès Leroy,

Camille Roux a changé votre rôle dans l’espace Maison Lumen : vous êtes maintenant rédacteur.

Pour ouvrir Fanal :
https://fanal.issoufi.fr/

Fanal
```

## Access requests

A viewer who opens a page that needs another role sees the access denied screen of the AccessDenied mockup (T15f), with « Demander l’accès rédacteur ». The button sends `POST /access-requests`, without a body:

- the API queues an e-mail to the admin who joined the workspace first, and answers 202 with their name, `{"admin_name": "Camille Roux"}`, for « Demande envoyée à Camille Roux »;
- an admin or an editor, who create posts already, gets 409 `access-not-needed`; a workspace whose admins' accounts are all gone, 409 `no-admin`;
- a member sends 3 requests a day at most, whether they find an admin or not: past that, 429 `too-many-attempts` with `Retry-After` ([Limits on the attempts](authentication.md#limits-on-the-attempts)).

The admin answers by changing the role in the team, whose change e-mails the viewer (above): that is the e-mail that the mockup promises. A request stores nothing but its attempt and its e-mail, so the team shows no pending request.

```
Objet : Inès Leroy demande l’accès rédacteur sur Fanal

Bonjour Camille Roux,

Inès Leroy (ines@maisonlumen.fr) a un accès en lecture à l’espace Maison Lumen et demande l’accès rédacteur, pour créer des publications.

Pour lui répondre, ouvrez l’équipe :
https://fanal.issoufi.fr/comptes

Fanal
```

## Invitations

1. An admin sends `POST /invitations` with `{"email": "lea@maisonlumen.fr", "role": "editor", "requires_review": true}`, the fields of the InviteMember mockup. The address is stored in lowercase, without its surrounding blanks.
2. The API saves the invitation with the hash of a token that nobody guesses, and queues the e-mail ([Queue of jobs](queue.md)). It answers the address, the role, the review and `expires_at`, 7 days later.
3. The e-mail holds the link `<web app>/invitation?jeton=<token>`. A new invitation of the same address replaces the pending one, whose link then serves no more; the accepted ones stay, as a trace.
4. The page of the link reads `GET /invitations/{token}`: the address, `workspace_name`, `invited_by` (null once the admin's account is gone), the role, `requires_review`, `expires_at` (the end of the link, in UTC) and `has_account`.
5. The person accepts with `POST /invitations/{token}/accept`:
   - an address without an account sends `{"name": "Léa Moreau", "password": "…"}`, which follow the rules of the sign-up ([Rules of the forms](authentication.md#rules-of-the-forms)); a 422 lists `blank_name`, `string_too_long` on `name` and `password_rules` on `password`, and each new account counts in the sign-up limit by IP address;
   - an address with an account sends its `password` alone, checked as a sign-in: a wrong one answers 401 `invalid-credentials` and counts in the sign-in limits ([Limits on the attempts](authentication.md#limits-on-the-attempts)).
6. The person joins the workspace with the role and the review of the invitation, the invitation is marked accepted, and a session opens in the workspace, as a sign-in without « Rester connecté » does: the response and the cookie are those of `POST /auth/login`.

An unknown, replaced, accepted or expired invitation answers 404 `invitation-not-found`. The invitation is locked while it is accepted, so the same link cannot make two members.

An account works in one workspace only: the sessions open in the first workspace of the user, and the web app has no way to switch. So the address of a member of the workspace answers 409 `already-member`, and that of an account of another workspace 409 `member-elsewhere`, both when the admin invites it and when the person accepts.

The e-mail, written in French from the payload of its job (`application/emails/messages.py`):

```
Objet : Camille Roux vous invite sur Fanal

Bonjour,

Camille Roux vous invite à rejoindre l’espace Maison Lumen sur Fanal, avec le rôle rédacteur.

Pour accepter l’invitation, ouvrez ce lien :
https://fanal.issoufi.fr/invitation?jeton=…

Il reste valable 7 jours et ne sert qu’une fois. Si vous n’attendiez pas cette invitation, ignorez ce message.

Fanal
```

## Errors

Besides those of [Authentication](authentication.md#errors):

| Code                   | Status | When                                                     |
| ---------------------- | ------ | -------------------------------------------------------- |
| `role-not-allowed`     | 403    | An editor or a viewer changes a member or invites one    |
| `member-not-found`     | 404    | No member of the workspace has this id                   |
| `invitation-not-found` | 404    | The invitation is unknown, replaced, accepted or expired |
| `last-admin`           | 409    | The change would leave the workspace without an admin    |
| `already-member`       | 409    | The address is a member of the workspace                 |
| `member-elsewhere`     | 409    | The address has an account in another workspace          |
| `access-not-needed`    | 409    | An admin or an editor asks for the editor role           |
| `no-admin`             | 409    | The workspace has no admin left to receive a request     |

## Web app

- **Screen**: `/comptes` (`apps/web/src/features/accounts/AccountsPage/`) shows « Comptes et
  équipe » under the name of the workspace, then the « Équipe » section
  (`features/team/TeamSection/`). The loader of the route reads `GET /members` and never fails:
  the section reads the cache, and a failed read shows the server error page. The connected
  accounts of the Accounts mockup come with T17.
- **Members**: each row shows the initials, in the signal color for the user and in the tint for
  the others, the name and the address, « (vous) » after the name of the user, the role, then the
  review. An admin « Publie sans validation »; an editor « Validation requise avant publication »
  or « Publie sans validation »; a viewer « Lit les publications, sans en créer ».
- **Roles**, from the TeamRoles mockup: an admin changes the role of a member in a native menu
  styled as a field, « Administrateur », « Rédacteur » or « Lecteur », named « Rôle de Hugo
  Martin »; the label shows above it on a phone only, where the menu and the box take the width of
  the row. The choice leaves at once, without a confirmation, as `PATCH /members/{user_id}`
  (`features/team/hooks/useMemberRole/`): the menu keeps it and waits, greyed with a turning mark
  (`aria-disabled`, so that it keeps the focus), then the member takes the answer, with the review
  of their new role, and the toast « Paul Garnier est maintenant rédacteur. Un e-mail l’en
  informe. » shows. A network failure or a 5xx puts the role back, with the toast « Le rôle de Paul
  Garnier n’a pas pu être changé. » and « Réessayer »; a 409 `last-admin` puts « Administrateur »
  back and tells under the row « L’espace doit garder au moins un administrateur. Nommez-en un
  autre avant de changer ce rôle. », until the next change. The only admin keeps their pill on
  their own row, with « Seul administrateur de l’espace. Nommez-en un autre avant de changer votre
  rôle. »; with another admin, their menu asks first, « Ne plus être administrateur ? », with
  « Annuler » and « Devenir rédacteur » or « Devenir lecteur » (a panel from the bottom on a
  phone). Once confirmed, the session is renewed, and the page follows the new role, without a
  toast since no e-mail leaves. An admin alone reads « Vous êtes seul dans l’équipe » under their
  row, with « Inviter un membre ».
- **Review**: an admin ticks or unticks the box of an editor, described by their name, which sends
  `PATCH /members/{user_id}` (`features/team/hooks/useMemberReview/`). The box follows the click
  at once; a failure puts it back, and a toast offers « Réessayer ». Editors and viewers read the
  team without the box nor « Inviter un membre » (`hooks/useCanManageTeam/`).
- **Invitation**: « Inviter un membre » opens the dialog of the InviteMember mockup
  (`TeamSection/InviteMemberDialog/`): the address, the role among three cards, « Rédacteur » by
  default, and for an editor « Faire valider ses publications avant envoi », ticked by default.
  « Envoyer l’invitation », or Enter, sends `POST /invitations`. An incomplete address is refused
  before, and the address of a member or of an account of another workspace under the field; any
  other failure shows above the buttons. Once sent, « C’est envoyé » tells the address, the role
  and the 7 days of the link; « Inviter quelqu’un d’autre » goes back to the form with an empty
  address and the same role, and « Terminer » closes. The address takes the focus each time the
  form shows (`hooks/useFocusWhen/`), rather than the close button that the native dialog would
  pick; the sentence of the sent step takes it when that step shows. Each opening starts a new
  dialog. The team does not change: the new member joins once they accept the link.
- **Page of the link**: `/invitation?jeton=` (`apps/web/src/features/auth/InvitationPage/`)
  follows the Invitation and MobileInvitation mockups, in the wide card under the brand. The
  loader of the route starts to read `GET /invitations/{token}` without waiting: the page shows
  a skeleton meanwhile, which screen readers hear as « Lecture de l’invitation… ». A lost network
  or a server error shows « Impossible d’ouvrir l’invitation » with « Réessayer » rather than the
  server error page, the visitor having no account yet; the button stays busy while it reads
  again, and the title of the next step takes the focus. The title « Rejoindre Maison Lumen »
  names the workspace, the line under it tells who invites and with which role, then a summary
  shows the square of the workspace, « Invitation de Camille Roux », the role and what it allows
  (`InvitationSummary/`), and the address of the invitation, read only, with « L’invitation est
  liée à cette adresse. ». A new address gives « Prénom et nom », a new password with the rules
  of the sign-up, and accepts the terms, then « Créer mon compte »; the address of an account,
  told so in a box first, gives its password alone, with « Mot de passe oublié ? », then « Se
  connecter et rejoindre ». The button waits until every rule is met and tells what is missing
  under it, then reads « Création du compte… » (« Connexion… » for an account) while it sends.
  The last line tells until when the link works, on the clock of the browser.
  `POST /invitations/{token}/accept` then opens the session in the workspace, as a sign-in
  without « Rester connecté »; the app forgets the data and the draft that another account left
  in the tab, opens the dashboard, and welcomes the member with the toast « Bienvenue, Léa ». A wrong
  password shows under its field; a member already reads « Aller à la connexion », an account of
  another workspace learns to ask the admin for another address, and a taken address or a lost
  network shows under the button. A link without a token, or that the API refuses (404
  `invitation-not-found`, or a 422 on the token), shows « Ce lien d’invitation ne fonctionne
  plus » with « Retour à la connexion », on opening or on sending; its title takes the focus when
  it replaces the form. Another link opened in the same tab starts the page again.
- **Access denied**: a viewer who opens `/publier` meets the screen of the AccessDenied mockup
  in place of the editor, in the layout of the app (`components/AccessDeniedPage/`, chosen by
  `features/compose/ComposeRoute/` with `hooks/useCanWritePosts/`): a lock, « Vous avez un accès en
  lecture », what the role allows in the workspace, then « Demander l’accès rédacteur » and
  « Voir le calendrier ». A saved post, `/publier/$postId`, keeps the editor, which a viewer reads
  without changing (`docs/posts.md`). The button sends `POST /access-requests`, and is disabled on
  the way; once the API took the request, « Demande envoyée à Camille Roux, administrateur. Vous
  recevrez un e-mail dès sa réponse. » replaces the buttons and takes the focus. A failure shows
  under the buttons: a role that needs no access any more, a workspace without an admin, a
  fourth request of the day, or a server that does not answer. The roles follow the changes of an
  admin: an editor whom an admin made a viewer meets the screen at their first refused change,
  since the 403 `role-not-allowed` renews the session, which brings the new role
  (`docs/authentication.md`, « Silent renewal »); a viewer whom an admin promoted gets the
  editor once the request answers 409 `access-not-needed`, which renews the session too, and the
  message asks to reload the page only when that renewal fails.
- **Mocks**: in development, MSW answers `/members`, `/invitations` and `/access-requests`
  (`apps/web/src/mocks/team/`)
  with the team of the Accounts mockup: Camille Roux, admin, and Hugo Martin, editor whose posts go
  through a review. They keep the changes and the invitations in the memory of the page, answer the
  same problems as the API, and send no e-mail. They start with an invitation of
  `lea@maisonlumen.fr`, an address without an account, as an editor whose posts go through a
  review: `/invitation?jeton=mock-invitation-demo`. Its acceptance creates the account, adds
  the member and opens the session; a reload forgets them, and brings the link back. A second
  invitation makes `ines@maisonlumen.fr` a viewer, `/invitation?jeton=mock-invitation-lecteur`,
  who then meets the access denied screen on `/publier`; their request names Camille Roux.

| Part    | Files                                                                                                                                                                                                                               |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Client  | `api/team.ts`: `listMembers`, `membersQueryOptions`, `updateMember`, `inviteMember`, `readInvitation`, `invitationQueryOptions`, `acceptInvitation`, `requestEditorAccess`                                                          |
| Denied  | `components/AccessDeniedPage/` with `useAccessRequest`, `features/compose/ComposeRoute/`, `hooks/useCanWritePosts/`; renewal on a 403 in `api/session/authorizedFetch.ts`                                                           |
| Screen  | `features/accounts/AccountsPage/`, `features/team/TeamSection/` with `MemberRow` (and its `RoleSelect`), `AloneState`, `DemotionDialog` and `InviteMemberDialog`, `useMemberReview`, `useMemberRole`                                |
| Link    | `features/auth/InvitationPage/` with `InvitationSteps`, `InvitationForm` and `InvalidInvitation`; rules in `features/auth/utils/invitation.ts`                                                                                      |
| Texts   | `features/team/constants/texts.ts`, labels in `features/team/utils/labels.ts` and `features/team/utils/roleChange.ts`, `features/auth/InvitationPage/constants.ts`                                                                  |
| Shared  | `components/Avatar/` (sizes and tones), `components/CheckboxField/` (sizes), `hooks/useCanManageTeam/`, `hooks/useFocusWhen/`, `constants/roles.ts` and `utils/roles.ts` (labels of the roles)                                      |
| Journey | `e2e/team.spec.ts`, on the real API: the team of an admin alone, then an invitation refused for a member and sent to a viewer; `e2e/roles.spec.ts`: a viewer who joins, then becomes an editor; `e2e/auth.spec.ts`: an unknown link |

## Code

| Layer     | Where                                                                                                                                                                                    |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Domain    | `domain/workspaces.py` (who manages the team, whose posts are reviewed), `domain/invitations.py` (lifetime)                                                                              |
| Use cases | `application/team/`: `list_members.py`, `update_member.py`, `invite_member.py`, `read_invitation.py`, `accept_invitation.py`, `request_editor_access.py`, their interfaces in `ports.py` |
| Adapters  | `adapters/database/repositories/team.py`, `adapters/database/repositories/invitations.py`                                                                                                |
| HTTP      | `api/team/` (routes, bodies, problems)                                                                                                                                                   |

The use cases are tested on in-memory doubles (`tests/application/team/fakes.py`), the routes on the same doubles (`tests/api/team/test_routes.py`), then a whole invitation, a request of the editor role and the isolation of the workspaces on Postgres (`tests/api/team/test_database.py`).

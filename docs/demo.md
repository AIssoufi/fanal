# Demo

Fanal is a technical demo: a visitor tries it on the Maison Lumen workspace, without an account of their own. [Demo data](database.md#demo-data) describes what the workspace holds.

## Demo session

`POST /auth/demo` opens a session of the shared demo account, Visiteur Démo (`demo@maisonlumen.fr`), without a password. The button « Essayer la démo » of the sign-in page calls it ([Web app](#web-app)). The account is an editor of Maison Lumen whose posts need no review: a visitor writes, schedules and publishes, but does not see the posts to review, which only an admin reaches, and changes neither the team nor the connected accounts.

- **One account for every visitor**: each call opens a session of its own, which ends with the browser or after 12 hours without activity, like a sign-in without « Rester connecté ». The reset of the night closes them all.
- **Locked**: nobody may lock the other visitors out, nor make Fanal write to a real address ([Locked actions](#locked-actions)). A password reset request for the address of the account sends nothing. Its name and time zone still change, until the next reset.
- **Rotation**: a replaced refresh token that comes back closes only its own session, not those of the other visitors ([Authentication](authentication.md#tokens-and-sessions)).
- **Limit**: an IP address may open 10 demo sessions an hour, then 429. Each session keeps a refresh token in the database until the reset.
- **Missing demo**: before the first seed, the route answers 503 `demo-unavailable`.
- Like every member of the demo, the account has no password: `POST /auth/login` never opens it.

## Locked actions

The API refuses these actions to Visiteur Démo with 403 `demo-account-locked`, before it looks at the role: an admin of the demo is refused as an editor is. Nothing changes in the database, and no e-mail leaves. The `detail` of the problem is a sentence in French, which the web app shows as it is (`DemoLock` in `apps/api/src/fanal/domain/demo.py`); each one starts with « Compte de démonstration partagé : ».

| Action                                              | Routes                                                                                                                                       | Rest of the sentence                                             |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Change the role or the review of a member           | `PATCH /members/{user_id}`                                                                                                                   | « les rôles ne se changent pas. Rien n’est changé. »             |
| Invite someone                                      | `POST /invitations`                                                                                                                          | « personne ne peut être invité. Rien n’est envoyé. »             |
| Connect, reconnect, change or disconnect an account | `POST /accounts/connect/{network}`, `POST /accounts/{account_id}/reconnect`, `PATCH /accounts/{account_id}`, `DELETE /accounts/{account_id}` | « les réseaux connectés ne se changent pas. Rien n’est changé. » |
| Change the password                                 | `POST /me/password`                                                                                                                          | « le mot de passe ne se change pas. Rien n’est changé. »         |
| Change the address                                  | `PATCH /me` with another address                                                                                                             | « l’adresse ne se change pas. Rien n’est changé. »               |
| Delete the account                                  | `POST /me/deletion/google`, `POST /me/deletion`                                                                                              | « il ne se supprime pas. Rien n’est supprimé. »                  |

A connection started before the refusal ends without an account: `GET /accounts/callback/{network}` sends the browser back to `/comptes?echec=erreur`, as for an admin who lost their role ([Accounts](accounts.md)).

A new route that changes the team, the accounts or the profile checks `is_demo_visitor` too, and adds its row here.

## Web app

The sign-in page (`/connexion`) shows the box « Découvrir sans compte » between « Se connecter » and « Pas encore de compte ? » (`apps/web/src/features/auth/LoginPage/DemoBox/`). Its button « Essayer la démo » calls `POST /auth/demo` (`useDemoSession`), then:

- opens the session as a sign-in without « Rester connecté »;
- forgets what another account left in the tab: the cache of the reads and the draft of the editor;
- opens the dashboard, whatever the `retour` parameter, which named a page of another account.

While the request runs, the button turns grey, says « Ouverture de la démo… », shows a turning mark and ignores clicks (`isLoading` of the `Button` of `@fanal/ui`); it keeps the focus, and the sign-in form stays usable. A failure shows its reason under the button, inside the box (`Callout` of `@fanal/ui`), and the button works again:

| Answer                  | Message                                                                  | Look           |
| ----------------------- | ------------------------------------------------------------------------ | -------------- |
| 503 `demo-unavailable`  | La démo n’est pas prête pour le moment. Réessayez dans quelques minutes. | Grey, a status |
| 429                     | Trop de démos ouvertes depuis cette connexion. Réessayez dans une heure. | Red, an alert  |
| Lost network, any other | La démo ne répond pas pour le moment. Réessayez dans un instant.         | Red, an alert  |

### During the demo

The session tells whether it belongs to Visiteur Démo: `user.is_demo` in the answer of the routes that open or renew a session, and `is_demo` in `GET /me` ([Authentication](authentication.md#routes)). The web app reads it from the session store (`isDemoSession`, `useIsDemoSession`) and never compares the address itself.

- **Banner**: at the top of the content of every signed-in page, above the title and beside the navigation, « Démo partagée : les autres visiteurs voient vos changements, et tout revient à zéro chaque nuit. » with « Créer mon compte » (`AppLayout/DemoBanner/`). A phone shows one line, « Démo partagée, remise à zéro chaque nuit », without the link; screen readers read the long sentence everywhere. It cannot be closed, and it is a note (`role="note"`, named « Démo »), read once rather than announced.
- **« Créer mon compte »** (`AppLayout/CreateAccountLink/`): signs out of the demo (`POST /auth/logout`), then opens `/inscription`. When the API cannot be reached, the visitor stays in the demo and a toast offers « Réessayer », as for any sign-out.
- **Phone menu**: the box « Démo partagée », the sections, « Créer mon compte » and « Quitter la démo » ([Navigation](navigation.md#phone-menu)).
- **Profile** (`/profil`), from the DemoProfile mockup: the initials with « Le compte de démonstration n’a pas de photo. »; the name and the time zone change, the address is read-only with « Compte de démonstration partagé : l’adresse ne se change pas. »; « Notifications par e-mail » tells that no e-mail leaves the demo; « Votre accès à la démo » shows the role of the session and whether its posts go through a review; « Mot de passe » has no form; « Session » tells « Dans la démo depuis 14 h 32. La remise à zéro de cette nuit fermera la session. », from `session_started_at` in the time zone of the user (the day too, « le 4 décembre à 22 h 10 », when the session opened another day), and « Quitter la démo » signs out.
- **Accounts and team** (`/comptes`), from the DemoRoles mockup: whatever the role, the accounts show without « Connecter un compte », « Reconnecter » nor « Paramètres », under « Compte de démonstration partagé : les réseaux connectés ne se changent pas. », and the team without the menus of the roles, the boxes of the review nor « Inviter un membre », under « Compte de démonstration partagé : les rôles ne se changent pas, et aucun membre ne peut être ajouté ni retiré. » (`components/DemoLockedNotice/`).
- **Refused action**: a page opened before the refusal may still offer one of the [locked actions](#locked-actions) on the accounts or the team. The sentence of the API then shows in an error toast with « Fermer » (`hooks/useDemoLockToast/`), and the page goes back to the values of the API. An open dialog closes first, since nothing behind it can be pressed.
- **Reset**: when the API refuses to renew a demo session, which the reset of the night closes, the dialog « La démo a été remise à zéro » opens over the page in place of « Votre session a expiré » (`features/auth/DemoResetDialog/`), its title focused. « Rouvrir la démo » opens a new demo session and the dashboard, with the messages of the sign-in page on a failure; « Aller à la connexion » forgets the session and opens the sign-in page. On a phone, the dialog rises from the bottom of the screen.

In development, the mocks answer `POST /auth/demo` with Visiteur Démo (`DEMO_VISITOR` of `apps/web/src/mocks/auth/constants.ts`), an editor of the Maison Lumen of the mocks without a password. The user journeys run on an API whose database holds the demo (`uv run fanal seed`), and `e2e/demo.spec.ts` opens it ([Testing](testing.md#writing-user-journeys)).

## Nightly reset

Cloud Scheduler calls `POST /internal/demo-reset` each night, with the same check of the caller as `POST /internal/dispatch` ([Queue of jobs](queue.md#route)): an OpenID Connect token of Cloud Scheduler in production, `INTERNAL_SECRET` on a developer's machine, 401 otherwise. Its job, `fanal-demo-reset`, runs at 3:00, Paris time ([Deployment](deployment.md#queue-of-jobs)).

The route runs the seed of `pnpm api:seed` as of the time of the call, in the transaction of the request, which it commits:

- what visitors changed goes away, and the posts of the catalog move to the days around the current one;
- a visitor signed in to the demo is signed out, since their sessions go with the demo users;
- the answer counts what the new workspace holds: `{"members": 4, "accounts": 5, "posts": 30}`.

In production, the API then signals the reset to a heartbeat, whose silence sends an alert: a reset that fails, or that does not run, is noticed the same night ([Deployment](deployment.md#monitoring)).

On a developer's machine, `pnpm api:seed` does the same, or `curl -X POST -H "Authorization: Bearer $INTERNAL_SECRET" http://localhost:8000/internal/demo-reset`.

## No real delivery

Nothing leaves Fanal from the demo workspace:

- **E-mails**: no e-mail goes to the addresses of the demo (`@maisonlumen.fr`), which the demo owns and nobody reads. In production, the delivery of Resend leaves them out, counts them as sent and logs their address and subject only (`adapters/email/demo_filter.py`, [E-mails](emails.md#sending)). On a developer's machine, without Resend, every e-mail goes to the logs.
- **Posts**: the Simulator publishes on every network, and the social accounts of the demo have no tokens.

## Code

| File                                                        | Role                                                                       |
| ----------------------------------------------------------- | -------------------------------------------------------------------------- |
| `apps/api/src/fanal/application/demo/reset_demo.py`         | Use case: replaces the demo as of now, commits, then signals it            |
| `apps/api/src/fanal/application/demo/ports.py`              | `DemoWorkspace`, `Heartbeat`, `DemoServices` and `DemoSummary`             |
| `apps/api/src/fanal/adapters/database/repositories/demo.py` | `SqlDemoWorkspace`: runs `seed_demo` on the async session, with `run_sync` |
| `apps/api/src/fanal/adapters/heartbeat/`                    | Signals the reset to Better Stack, or nothing without its address          |
| `apps/api/src/fanal/api/internal/router.py`                 | `POST /internal/demo-reset`                                                |
| `apps/api/src/fanal/domain/demo.py`                         | The shared account: its address, its name, `is_demo_visitor`               |
| `apps/api/src/fanal/application/auth/demo_session.py`       | Use case: opens a session of the shared account                            |
| `apps/api/src/fanal/api/auth/router.py`                     | `POST /auth/demo`                                                          |
| `apps/web/src/features/auth/LoginPage/DemoBox/`             | Box « Découvrir sans compte » and its texts                                |
| `apps/web/src/features/auth/hooks/useDemoSession/`          | Opens a demo session, for the box and the reset dialog                     |
| `apps/web/src/features/auth/utils/demo.ts`                  | `getDemoError`: the reason of a failure, from the error of the request     |
| `apps/web/src/features/auth/constants/demo.ts`              | Messages of a failure, « Ouverture de la démo… »                           |
| `apps/web/src/features/auth/DemoResetDialog/`               | « La démo a été remise à zéro »                                            |
| `apps/web/src/components/AppLayout/DemoBanner/`             | Banner of the demo, above every signed-in page                             |
| `apps/web/src/components/AppLayout/CreateAccountLink/`      | « Créer mon compte »: leaves the demo for the sign-up page                 |
| `apps/web/src/hooks/useIsDemoSession/`                      | Whether the session, open or expired, is a demo one                        |

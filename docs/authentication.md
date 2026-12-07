# Authentication

The API signs users up and in by itself, without an outside provider ([ADR 0005](adr/0005-auth-maison.md), French): passwords hashed with Argon2id, a short-lived access token kept in memory by the web app, and a refresh token in a cookie that scripts cannot read. A user who forgot their password receives a link by e-mail; a signed-in user changes their profile and their password through `/me`. An account may also sign in with Google, at the same address ([Sign-in with Google](#sign-in-with-google)).

## Routes

| Route                       | Does                                                                                                      | Answers                 |
| --------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------- |
| `POST /auth/signup`         | Creates the user, their workspace and makes them its admin, then opens a session                          | 201, 409, 422, 429      |
| `POST /auth/login`          | Opens a session on the first workspace of the user                                                        | 200, 401, 403, 422, 429 |
| `POST /auth/demo`           | Opens a session of the shared demo account, without a password ([Demo](demo.md))                          | 200, 429, 503           |
| `POST /auth/refresh`        | Replaces the refresh token of the cookie and returns a new access token                                   | 200, 401                |
| `POST /auth/logout`         | Closes the session of the cookie and drops the cookie                                                     | 204                     |
| `GET /auth/google`          | Sends the browser to Google, with the sign-in on its way in a cookie                                      | 303, 422                |
| `GET /auth/google/callback` | Opens a session on the account of the address that Google verified, then sends the browser to the web app | 303, 422, 503           |

| Route                               | Does                                                                                                                 | Answers                 |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| `POST /auth/password-reset`         | Sends a password reset link to the account of an address, if there is one                                            | 202, 422, 429           |
| `POST /auth/password-reset/check`   | Tells the address of the account of a valid link, without using the link                                             | 200, 400, 422           |
| `POST /auth/password-reset/confirm` | Replaces the password with a valid link, then closes every session                                                   | 204, 400, 422           |
| `GET /me`                           | Returns the profile of the signed-in user, when their session started and whether it is the demo account (`is_demo`) | 200, 401                |
| `PATCH /me`                         | Changes their name, address or time zone                                                                             | 200, 401, 403, 409, 422 |
| `POST /me/password`                 | Changes their password, then closes their other sessions                                                             | 204, 401, 403, 422, 429 |

The routes that open a session return the access token, its lifetime (`expires_in`, in seconds), the user, with whether they are Visiteur Démo, the shared account of the demo (`is_demo`, [Demo](demo.md#during-the-demo)), and the workspace with the user's role there and whether their posts go through a review (`requires_review`, always `false` but for an editor, [Posts](posts.md#reviews)); Swagger (`/docs`) shows the bodies and their examples, and its "Authorize" button takes an access token for the `/me` routes. Those read it in `Authorization: Bearer`: without a valid one, they answer 401 `invalid-access-token`, after which the web app renews its session once. Without a database (`DATABASE_URL` unset), every route answers 503.

## Tokens and sessions

- **Access token**: a JWT signed with HMAC SHA-256 by `JWT_SECRET`, valid for 15 minutes, holding the user id (`sub`) and the id of the session (`sid`). The web app keeps it in memory only and sends it in `Authorization: Bearer`.
- **Session**: each sign-in or sign-up opens a session, with its own id and start time, which the refresh tokens that replace one another keep (`session_id`, `session_started_at`). The profile shows when the session started; changing the password keeps the session of the call open, which only the `sid` of the access token tells, since the cookie goes to `/auth` alone.
- **Refresh token**: 256 random bits, in the `fanal_refresh` cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, path `/auth`, so only the renewal and the sign-out receive it. The database keeps its SHA-256 alone (`refresh_tokens`).
- **Lifetime**: with "Rester connecté sur cet ordinateur" ticked (`remember`), the session lasts 30 days without activity and the cookie outlives the browser. Otherwise, and after a sign-up, the cookie goes when the browser closes and the session lasts 12 hours without activity. Each renewal pushes the expiry back and keeps that choice.
- **Rotation**: a refresh token serves once. A renewal marks it as replaced (`replaced_at`) and hands out a new one. When a replaced token comes back, someone may hold a copy of it: every session of the user closes. The shared demo account closes only the session of that token, so that one visitor never signs the others out ([Demo](demo.md#demo-session)). A token closed by a sign-out is only refused.
- Two renewals with the same token run one after the other (the row is locked, `SELECT … FOR UPDATE`): the second one sees a replaced token. The web app must therefore renew once at a time, across its tabs too (T07b).

The cookie needs the API on the same site as the web app: `api.fanal.issoufi.fr` and `fanal.issoufi.fr` share `issoufi.fr`, and `localhost:8000` and `localhost:5173` share `localhost`. A pull request preview on another domain, such as `*.pages.dev`, would not send it.

## Sign-in with Google

"Continuer avec Google" signs in an account that exists, at the address that Google verified ([ADR 0010](adr/0010-connexion-google-sans-authlib.md), French). Google makes no account: an address without one is refused. It gives no more than the password reset already does, a link sent to the same address.

- **Start**: the button leads the browser to `GET /auth/google?remember=<bool>&return_path=<page>`, as a link rather than a request of a script. The API draws a state, a nonce and a PKCE verifier, keeps them with the choice to stay signed in and the page to come back to in the `fanal_google_sign_in` cookie, then sends the browser to Google, which offers every account of the browser (`prompt=select_account`) and asks for the id and the address alone (`openid email`). The cookie is a JWT signed with a key derived from `JWT_SECRET`, valid ten minutes, `HttpOnly`, `Secure`, `SameSite=Lax`, and sent to `/auth/google` only. Nothing is stored in the database: only the browser that started the sign-in can end it.
- **End**: Google sends the browser back to `GET /auth/google/callback`. Without the cookie, with another state, or after ten minutes, the sign-in has expired. Otherwise the API exchanges the code with the verifier and the secret of the client, then checks the identity token that Google answers with: signed by a key of Google (the keys that check Cloud Scheduler, `adapters/security/google_keys.py`), issued by `accounts.google.com`, for the client of Fanal (`aud`, and `azp` when present), not expired, and holding the nonce of the cookie. Google must have verified the address (`email_verified`).
- **Session**: the address leads to its account, in any case, and the session opens on its first workspace, as a sign-in with a password does, lasting as the user chose at the start. It forgets the failed sign-ins of the address. The shared demo account is never signed in with Google. The cookie of the start serves once: the end drops it.
- **Back to the web app**: once signed in, the browser goes to `<WEB_APP_URL><page>`, the dashboard `/` by default, with the refresh token in its cookie; the web app restores the session with `POST /auth/refresh`, as after a reload. Otherwise it goes to `<WEB_APP_URL>/connexion?echec=<reason>`, with `&retour=<page>` unless the page is the dashboard.
- **Page to come back to**: a path of the web app only, starting with a single `/`, 2000 characters at most, without control characters; anything else leads to the dashboard (`api/auth/google_redirects.py`), as `retour` does in the web app.
- **Limits**: no attempt is counted. Google limits its own pages, and no password can be guessed through these routes.
- **Client of Google**: an OAuth client of the type "Web application" of the Google Cloud project, whose authorized redirect URIs hold the callback of each API that uses it, such as `http://localhost:8000/auth/google/callback` on a developer's machine. Without it, both routes lead to `/connexion?echec=indisponible`.

| `echec`          | When                                                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `refus`          | The user closed the page of Google without picking an account (`access_denied`)                                         |
| `expire`         | No cookie of the start, another state, or more than ten minutes                                                         |
| `compte-inconnu` | No account of Fanal uses the address, or it is the address of the shared demo account                                   |
| `sans-espace`    | The account belongs to no workspace                                                                                     |
| `indisponible`   | The API has no OAuth client of Google                                                                                   |
| `erreur`         | Another error of Google, a code that Google refused, Google out of reach, a token not valid, or an address not verified |

## Rules of the forms

The sign-up form of the web app checks the same rules while the user types, and the sign-in form when it is sent (`apps/web/src/features/auth/utils/rules.ts`, Zod schemas in `schemas.ts`); the API names the broken one in its 422 (`errors[].code`). Like Python, the web app counts the characters as code points, so an emoji counts once, and takes as blanks the characters of `str.strip()`.

| Field                    | Rule                                                                                             | Code of the error                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| `email`                  | A name, an at sign, a domain with a dot (`[^\s@]+@[^\s@]+\.[^\s@]+`), 320 characters at most     | `incomplete_email`, `string_too_long`                   |
| `password`               | 8 to 256 characters, a digit (0-9) and a capital letter (A-Z)                                    | `string_too_short`, `string_too_long`, `password_rules` |
| `name`, `workspace_name` | 1 to 120 characters, not only blanks                                                             | `blank_name`, `string_too_short`, `string_too_long`     |
| `time_zone`              | An IANA time zone that the API knows (`zoneinfo`), such as `Europe/Paris`, 64 characters at most | `unknown_time_zone`, `string_too_long`                  |

The addresses are stored in lowercase and without surrounding blanks, so `Camille@MaisonLumen.fr` signs in as `camille@maisonlumen.fr`. The names lose their surrounding blanks. The rules live in `fanal/domain/passwords.py` and `fanal/domain/users.py`. The new passwords of a reset and of `POST /me/password` follow the same rules.

## Password reset

- **Request**: `POST /auth/password-reset` answers 202 with an empty body, whether the address has an account or not. For an account, it stores a new link in place of its previous ones and adds a `send_email` job, in the same transaction.
- **Link**: `<WEB_APP_URL>/mot-de-passe-oublie?jeton=<token>`, 256 random bits. The database keeps the SHA-256 of the token alone (`password_resets`), and the link expires an hour after the request (`fanal/domain/password_resets.py`).
- **Use**: the page of the link reads the address of the account with `POST /auth/password-reset/check`, which leaves the link valid, then sends the new password to `POST /auth/password-reset/confirm`. The token goes in the body, out of the logs of the addresses. Choosing the password deletes every link of the account, closes all its sessions and forgets the failed sign-ins of its address. An unknown, used, replaced or expired link answers 400 `invalid-reset-link`.
- **E-mail**: `uv run fanal dispatch` sends the due e-mails of the queue, 20 at most per run. Without `RESEND_API_KEY`, as on a developer's machine, it writes them whole in the logs, link included: run it after a request and read the link there; in production, Resend delivers them ([E-mails](emails.md#sending)). A sent job keeps only its template, never the token; a delivery that fails is tried again after 1, 5, then 15 minutes, and the job is marked `failed` with its reason after its 5th try ([Queue of jobs](queue.md)). The text of the e-mail is in `fanal/application/emails/messages.py` ([E-mails](emails.md)).

## Profile

- **Values**: `GET /me` returns the name, the address and the time zone of the user, when they last chose their password (`password_changed_at`: at sign-up, then at each change or reset) and when the session of the access token started. `PATCH /me` replaces the values it is given; one left out, or `null`, stays.
- **Address**: it changes at once, without a confirmation by e-mail. One that another account uses answers 409 `email-taken`. The shared demo account keeps its address and its password: a change answers 403 `demo-account-locked`, and a password reset request for its address sends nothing.
- **Password**: `POST /me/password` checks the current password first. A wrong one answers 422 with the code `wrong_password` on `current_password`, and counts as a failed sign-in of the address and of the IP address, against the same limits: a stolen access token does not let anyone guess the password. Once changed, the failures of the address are forgotten and every other session of the user closes; the session of the call stays open.

## Limits on the attempts

| What is counted                            | Limit                | Then                                           |
| ------------------------------------------ | -------------------- | ---------------------------------------------- |
| Failed sign-ins of an e-mail address       | 5 within 15 minutes  | 429 until the oldest failure is 15 minutes old |
| Failed sign-ins from an IP address         | 20 within 15 minutes | Same                                           |
| Sign-ups from an IP address                | 5 within an hour     | 429 until the oldest sign-up is an hour old    |
| Password reset requests for an address     | 3 within an hour     | 429 until the oldest request is an hour old    |
| Password reset requests from an IP address | 10 within an hour    | Same                                           |
| Requests of the editor role by a member    | 3 within a day       | 429 until the oldest request is a day old      |
| Demo sessions opened from an IP address    | 10 within an hour    | 429 until the oldest session is an hour old    |

- A 429 gives the seconds to wait in `Retry-After`. A successful sign-in forgets the failures of its address, not those of its IP address.
- A password reset request counts whether the address has an account or not, so that the limit tells nothing either. Each one may send an e-mail, and the free offer of Resend sends 100 a day.
- A wrong current password on `POST /me/password` counts as a failed sign-in.
- A new account made from an invitation counts as a sign-up of its IP address.
- The counts live in Postgres (`auth_attempts`), so that they hold across the instances of Cloud Run and their restarts. The table keeps a SHA-256 of each address, never the address itself, and forgets the attempts older than the longest window, a day.
- An unknown address takes as long to refuse as a wrong password: the API checks a dummy hash. The answer is the same for both (`invalid-credentials`). A sign-up tells, however, that an address is taken (409).
- Behind Cloud Run, Uvicorn reads the IP address from `X-Forwarded-For` (`--proxy-headers`), which a client can fill in: the limit per address is the one that holds.

## Errors

Every error is a problem (RFC 9457, `application/problem+json`). The `type` of those of Fanal is `https://fanal.issoufi.fr/problems/<code>`; the web app picks its message from it.

| Code                   | Status | When                                                                                                  |
| ---------------------- | ------ | ----------------------------------------------------------------------------------------------------- |
| `invalid-request`      | 422    | A value breaks a rule, or the current password is wrong (`wrong_password`); `errors` lists each one   |
| `invalid-credentials`  | 401    | Wrong address or password                                                                             |
| `invalid-access-token` | 401    | Access token missing, malformed, forged, expired, or of a deleted account; `WWW-Authenticate: Bearer` |
| `invalid-reset-link`   | 400    | Password reset link unknown, used, replaced or expired                                                |
| `email-taken`          | 409    | Another account uses the address                                                                      |
| `no-workspace`         | 403    | The account belongs to no workspace                                                                   |
| `invalid-session`      | 401    | Refresh token missing, unknown, expired or closed                                                     |
| `demo-account-locked`  | 403    | The shared demo account asks for another address or password                                          |
| `too-many-attempts`    | 429    | A limit is reached; see `Retry-After`                                                                 |
| `demo-unavailable`     | 503    | The demo account is missing, as before the first seed                                                 |
| `database-unavailable` | 503    | The API has no database                                                                               |

The other errors, such as an unknown route, have the type `about:blank`. A 422 never repeats the values sent, which may hold a password. The API exposes `Retry-After` to the web app through CORS (`expose_headers`), which browsers hide otherwise.

## Web app

- **Screens**: `/connexion` and `/inscription` (`apps/web/src/features/auth/`). Once signed in, the app opens the page of the `retour` parameter, or else the dashboard; once signed up, the accounts page. « Essayer la démo », under the sign-in form, opens the shared demo account ([Demo](demo.md#web-app)). The messages of each problem are in `features/auth/constants/messages.ts`.
- **Password reset**: `/mot-de-passe-oublie` (`features/auth/ForgotPasswordPage/`) asks for a link by address, then tells to check the inbox, whether the account exists or not; "Renvoyer le lien" asks again, which replaces the previous link. With the `jeton` of a link, the page reads the address of the account (`POST /auth/password-reset/check`), then asks for the new password and its confirmation, with the rules of the sign-up, and sends them (`POST /auth/password-reset/confirm`). Once saved, the session of the tab is forgotten, since the API closed them all, and "Se connecter" opens the sign-in page. A link that no longer works brings the request of a link back, with a message. The title of each step that replaces another takes the focus.
- **Invitation**: `/invitation?jeton=` (`features/auth/InvitationPage/`) joins the workspace of an invitation, with a new account or the one of the address, and opens the session there: see [Team](team.md#web-app).
- **Profile**: `/profil` (`apps/web/src/features/profile/`) reads `GET /me` in the loader of its route, which never fails: the page reads the cache, and its query takes a failed read to the server error page, whose "Réessayer" reads again. The "Informations" card sends the name, the address and the time zone together (`PATCH /me`), checked with the rules of the sign-up; the "Enregistrer" button of the header submits it through its `form` attribute. Once saved, the cache keeps the new profile and the session store the new name and address (`updateUser`), so the navigation shows them; "Modifications enregistrées" stays until the user types again. The menu of the time zones offers Europe/Paris, Indian/Comoro and America/Montreal, and the zone of the user when it is another, each with its offset of the day. The "Mot de passe" card sends the current password and the new one, with the rules of the sign-up (`POST /me/password`): the API closes the other sessions and keeps the one of the tab. The "Session" card tells since when the session of the tab is open, in the time zone of the user. The messages are in `features/profile/constants/messages.ts`.
- **Sign-out**: "Se déconnecter", in the "Session" card of the profile, as an icon button next to "Mon profil" in the sidebar and at the bottom of the phone menu ([Navigation](navigation.md#phone-menu)), calls `POST /auth/logout` (`features/auth/hooks/useLogOut/`), which closes the session of the cookie. The app then opens `/connexion`, forgets the session of the tab and empties the cache. When the API cannot be reached, the session stays and a toast offers "Réessayer". The other tabs stay signed in until their next renewal, which the API refuses: their session then expires. On a tablet or a phone, the sign-out is on the profile until the mobile menu (T22).
- **Protected pages**: the pages with the navigation open only with a session. Before each of them, `requireSession` (`apps/web/src/router/utils/session.ts`) restores the session of the cookie when the tab has none, as after a reload, and renews one whose token expires within a minute. Without a session, the sign-in page opens with the page asked for, `/connexion?retour=/calendrier%3Fvue%3Dsemaine`, and brings the user back once signed in. `retour` takes only a path of the app: anything that would lead to another site, such as `//evil.example`, leads to the dashboard (`router/utils/returnPath.ts`). Without a session in memory, an API that cannot be reached or fails shows the server error page.
- **Session expired**: when the API refuses to renew the session of a user who was working, during a request or before a page, the session becomes the expired one of the store (`expiredSession`), and the session expired dialog opens over the page (`features/auth/SessionExpiredDialog/`). "Se reconnecter" signs the same address in again, with the choice to stay signed in of the sign-in of this tab (`false` when the tab does not know it, as after a reload), then the reads of the page run again: the page stays as it was. "Changer de compte" forgets that session and opens the sign-in page. The navigation keeps the names of the expired session under the dialog. A session of the demo, which has no password, gets « La démo a été remise à zéro » instead ([Demo](demo.md#during-the-demo)).
- **Session in memory**: the access token, its expiry, the user and the workspace live in a Zustand store (`apps/web/src/api/session/store.ts`), never in `localStorage`. The store also keeps whether the user chose to stay signed in, when this tab saw the sign-in. A reload loses them all; the first page then restores the session from the cookie.
- **Silent renewal**: every request of `apiClient` goes through `authorizedFetch` (`api/session/authorizedFetch.ts`). It renews the token first when it expires within a minute, and after a 401 renews once and sends the request again. When the API refuses the renewal (401), the session expires; a network or server failure keeps it. A 403 `role-not-allowed` tells that an admin may have changed the role of the user since the session opened: unless it was renewed just before, the session is renewed, and the app follows the role that the API answers, such as the access denied screen of a viewer in place of the editor (`docs/team.md`, « Web app »). That request does not leave again, and its 403 comes back to its screen.
- **One renewal at a time**: the requests of a tab share the renewal on its way, and the tabs take turns through the Web Lock `fanal-session-renewal` (`navigator.locks`), so two renewals never send the same cookie. A browser without Web Locks renews without the lock.
- **Two clients**: the `/auth` routes go through `authClient` (`api/authClient.ts`), which sends the cookie (`credentials: 'include'`) but neither the access token nor a renewal.
- **Mocks**: in development, MSW answers the `/auth` routes (`apps/web/src/mocks/auth/`) with the demo account `camille@maisonlumen.fr` and the password `Lanterne2026`, and keeps the accounts created by a sign-up. `POST /auth/demo` opens the shared demo account, Visiteur Démo, which has no password. They answer the `/me` routes too (`mocks/profile/`), and know the session of each access token, so a new password closes the other sessions of the account and keeps the one of the call. The demo account starts with a password reset link, `/mot-de-passe-oublie?jeton=mock-reset-demo`, since opening the link of an e-mail reloads the page. A request for a link sends no e-mail and replaces the previous links of the account; a link serves once and never expires, and the new password closes every session of the account, as with the API. The mocks live in the memory of the page: a reload forgets the session, those accounts and the changes of the links, so a signed-in page then opens the sign-in page. The mocks count no attempts: a 429 shows only with the real API, or in a test.

## Settings

| Variable               | Purpose                                                                                                                                                                                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WEB_APP_URL`          | Address of the web app, where the links of the e-mails lead, such as `https://fanal.issoufi.fr`. `http://localhost:5173` by default.                                                                                                                                                                          |
| `JWT_SECRET`           | Key that signs the access tokens, 32 characters or more (`openssl rand -hex 32`). Leave it empty on a local machine: the API draws one at each start and logs a warning; the web app then renews its token. In production, it comes from Secret Manager ([Deployment](deployment.md#settings-of-production)). |
| `GOOGLE_CLIENT_ID`     | Id of the OAuth client of Google that signs users in, such as `1234-abcd.apps.googleusercontent.com`, set with `GOOGLE_CLIENT_SECRET`. Leave both empty, as `.env.example` does: "Continuer avec Google" then tells that it is off. Production has none until T25c.                                           |
| `GOOGLE_CLIENT_SECRET` | Secret of that client, sent with each code.                                                                                                                                                                                                                                                                   |
| `SIGNUPS_PER_HOUR`     | Sign-ups that an IP address may make in an hour, an account made from an invitation included: 5 by default, from 1 to 1000. Leave it unset in production. Only the API of the user journeys raises it, to 50, since they all sign up from the loopback ([Testing](testing.md#writing-user-journeys)).         |

## Code

| Layer     | Where                                                                                                                                                                                                                                                                                                  |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Domain    | `domain/passwords.py`, `domain/users.py`, `domain/sessions.py`, `domain/attempts.py`, `domain/password_resets.py`, `domain/demo.py`                                                                                                                                                                    |
| Use cases | `application/auth/`: `signup.py`, `login.py`, `google_sign_in.py`, `demo_session.py`, `refresh_session.py`, `logout.py`, `request_password_reset.py`, `read_password_reset.py`, `reset_password.py`, their interfaces in `ports.py`; `application/profile/`; `application/emails/` (texts and sending) |
| Adapters  | `adapters/security/` (Argon2id, JWT, the seal of a sign-in with Google, the keys of Google), `adapters/oauth/google.py` (client of Google), `adapters/database/repositories/`, `adapters/email/` (logs)                                                                                                |
| HTTP      | `api/auth/` (routes, bodies, cookie, access token, problems; `google.py` and `google_redirects.py` for Google), `api/profile/` (`/me`), `api/problems.py`                                                                                                                                              |

The use cases are tested on in-memory doubles (`tests/application/auth/fakes.py`, with a Google of the tests in `google_fakes.py`), the routes on the same doubles (`tests/api/auth/`, `tests/api/profile/`), the client of Google against a token endpoint simulated with httpx and RSA keys drawn by the tests (`tests/adapters/oauth/test_google.py`), then the whole cycle on Postgres (`tests/api/auth/test_database.py`).

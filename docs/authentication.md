# Authentication

The API signs users up and in by itself, without an outside provider ([ADR 0005](adr/0005-auth-maison.md), French): passwords hashed with Argon2id, a short-lived access token kept in memory by the web app, and a refresh token in a cookie that scripts cannot read.

## Routes

| Route                | Does                                                                             | Answers                 |
| -------------------- | -------------------------------------------------------------------------------- | ----------------------- |
| `POST /auth/signup`  | Creates the user, their workspace and makes them its admin, then opens a session | 201, 409, 422, 429      |
| `POST /auth/login`   | Opens a session on the first workspace of the user                               | 200, 401, 403, 422, 429 |
| `POST /auth/refresh` | Replaces the refresh token of the cookie and returns a new access token          | 200, 401                |
| `POST /auth/logout`  | Closes the session of the cookie and drops the cookie                            | 204                     |

The routes that open a session return the access token, its lifetime (`expires_in`, in seconds), the user and the workspace with the user's role there; Swagger (`/docs`) shows the bodies and their examples. Without a database (`DATABASE_URL` unset), every route answers 503.

## Tokens and sessions

- **Access token**: a JWT signed with HMAC SHA-256 by `JWT_SECRET`, valid for 15 minutes, holding the user id (`sub`). The web app keeps it in memory only and sends it in `Authorization: Bearer`.
- **Refresh token**: 256 random bits, in the `fanal_refresh` cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, path `/auth`, so only the renewal and the sign-out receive it. The database keeps its SHA-256 alone (`refresh_tokens`).
- **Lifetime**: with "Rester connecté sur cet ordinateur" ticked (`remember`), the session lasts 30 days without activity and the cookie outlives the browser. Otherwise, and after a sign-up, the cookie goes when the browser closes and the session lasts 12 hours without activity. Each renewal pushes the expiry back and keeps that choice.
- **Rotation**: a refresh token serves once. A renewal marks it as replaced (`replaced_at`) and hands out a new one. When a replaced token comes back, someone may hold a copy of it: every session of the user closes. A token closed by a sign-out is only refused.
- Two renewals with the same token run one after the other (the row is locked, `SELECT … FOR UPDATE`): the second one sees a replaced token. The web app must therefore renew once at a time, across its tabs too (T07b).

The cookie needs the API on the same site as the web app: `api.fanal.issoufi.fr` and `fanal.issoufi.fr` share `issoufi.fr`, and `localhost:8000` and `localhost:5173` share `localhost`. A pull request preview on another domain, such as `*.pages.dev`, would not send it.

## Rules of the forms

The sign-up form of the web app checks the same rules while the user types, and the sign-in form when it is sent (`apps/web/src/features/auth/utils/rules.ts`, Zod schemas in `schemas.ts`); the API names the broken one in its 422 (`errors[].code`). Like Python, the web app counts the characters as code points, so an emoji counts once, and takes as blanks the characters of `str.strip()`.

| Field                    | Rule                                                                                         | Code of the error                                       |
| ------------------------ | -------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `email`                  | A name, an at sign, a domain with a dot (`[^\s@]+@[^\s@]+\.[^\s@]+`), 320 characters at most | `incomplete_email`, `string_too_long`                   |
| `password`               | 8 to 256 characters, a digit (0-9) and a capital letter (A-Z)                                | `string_too_short`, `string_too_long`, `password_rules` |
| `name`, `workspace_name` | 1 to 120 characters, not only blanks                                                         | `blank_name`, `string_too_short`, `string_too_long`     |

The addresses are stored in lowercase and without surrounding blanks, so `Camille@MaisonLumen.fr` signs in as `camille@maisonlumen.fr`. The names lose their surrounding blanks. The rules live in `fanal/domain/passwords.py` and `fanal/domain/users.py`.

## Limits on the attempts

| What is counted                      | Limit                | Then                                           |
| ------------------------------------ | -------------------- | ---------------------------------------------- |
| Failed sign-ins of an e-mail address | 5 within 15 minutes  | 429 until the oldest failure is 15 minutes old |
| Failed sign-ins from an IP address   | 20 within 15 minutes | Same                                           |
| Sign-ups from an IP address          | 5 within an hour     | 429 until the oldest sign-up is an hour old    |

- A 429 gives the seconds to wait in `Retry-After`. A successful sign-in forgets the failures of its address, not those of its IP address.
- The counts live in Postgres (`auth_attempts`), so that they hold across the instances of Cloud Run and their restarts. The table keeps a SHA-256 of each address, never the address itself, and forgets the attempts older than an hour.
- An unknown address takes as long to refuse as a wrong password: the API checks a dummy hash. The answer is the same for both (`invalid-credentials`). A sign-up tells, however, that an address is taken (409).
- Behind Cloud Run, Uvicorn reads the IP address from `X-Forwarded-For` (`--proxy-headers`), which a client can fill in: the limit per address is the one that holds.

## Errors

Every error is a problem (RFC 9457, `application/problem+json`). The `type` of those of Fanal is `https://fanal.issoufi.fr/problems/<code>`; the web app picks its message from it.

| Code                   | Status | When                                              |
| ---------------------- | ------ | ------------------------------------------------- |
| `invalid-request`      | 422    | A value breaks a rule; `errors` lists each one    |
| `invalid-credentials`  | 401    | Wrong address or password                         |
| `email-taken`          | 409    | Another account uses the address                  |
| `no-workspace`         | 403    | The account belongs to no workspace               |
| `invalid-session`      | 401    | Refresh token missing, unknown, expired or closed |
| `too-many-attempts`    | 429    | A limit is reached; see `Retry-After`             |
| `database-unavailable` | 503    | The API has no database                           |

The other errors, such as an unknown route, have the type `about:blank`. A 422 never repeats the values sent, which may hold a password. The API exposes `Retry-After` to the web app through CORS (`expose_headers`), which browsers hide otherwise.

## Web app

- **Screens**: `/connexion` and `/inscription` (`apps/web/src/features/auth/`). Once signed in, the app opens the page of the `retour` parameter, or else the dashboard; once signed up, the accounts page. The messages of each problem are in `features/auth/constants/messages.ts`.
- **Protected pages**: the pages with the navigation open only with a session. Before each of them, `requireSession` (`apps/web/src/router/utils/session.ts`) restores the session of the cookie when the tab has none, as after a reload, and renews one whose token expires within a minute. Without a session, the sign-in page opens with the page asked for, `/connexion?retour=/calendrier%3Fvue%3Dsemaine`, and brings the user back once signed in. `retour` takes only a path of the app: anything that would lead to another site, such as `//evil.example`, leads to the dashboard (`router/utils/returnPath.ts`). Without a session in memory, an API that cannot be reached or fails shows the server error page.
- **Session expired**: when the API refuses to renew the session of a user who was working, during a request or before a page, the session becomes the expired one of the store (`expiredSession`), and the session expired dialog opens over the page (`features/auth/SessionExpiredDialog/`). "Se reconnecter" signs the same address in again, with the choice to stay signed in of the sign-in of this tab (`false` when the tab does not know it, as after a reload), then the reads of the page run again: the page stays as it was. "Changer de compte" forgets that session and opens the sign-in page. The navigation keeps the names of the expired session under the dialog.
- **Session in memory**: the access token, its expiry, the user and the workspace live in a Zustand store (`apps/web/src/api/session/store.ts`), never in `localStorage`. The store also keeps whether the user chose to stay signed in, when this tab saw the sign-in. A reload loses them all; the first page then restores the session from the cookie.
- **Silent renewal**: every request of `apiClient` goes through `authorizedFetch` (`api/session/authorizedFetch.ts`). It renews the token first when it expires within a minute, and after a 401 renews once and sends the request again. When the API refuses the renewal (401), the session expires; a network or server failure keeps it.
- **One renewal at a time**: the requests of a tab share the renewal on its way, and the tabs take turns through the Web Lock `fanal-session-renewal` (`navigator.locks`), so two renewals never send the same cookie. A browser without Web Locks renews without the lock.
- **Two clients**: the `/auth` routes go through `authClient` (`api/authClient.ts`), which sends the cookie (`credentials: 'include'`) but neither the access token nor a renewal.
- **Mocks**: in development, MSW answers the `/auth` routes (`apps/web/src/mocks/auth/`) with the demo account `camille@maisonlumen.fr` and the password `Lanterne2026`, and keeps the accounts created by a sign-up. They live in the memory of the page: a reload forgets the session and those accounts, so a signed-in page then opens the sign-in page. The mocks count no attempts: a 429 shows only with the real API, or in a test.

## Settings

| Variable     | Purpose                                                                                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `JWT_SECRET` | Key that signs the access tokens, 32 characters or more (`openssl rand -hex 32`). Leave it empty on a local machine: the API draws one at each start and logs a warning; the web app then renews its token. In production, it comes from Secret Manager (T05c). |

## Code

| Layer     | Where                                                                                                           |
| --------- | --------------------------------------------------------------------------------------------------------------- |
| Domain    | `domain/passwords.py`, `domain/users.py`, `domain/sessions.py`, `domain/attempts.py`                            |
| Use cases | `application/auth/`: `signup.py`, `login.py`, `refresh_session.py`, `logout.py`, their interfaces in `ports.py` |
| Adapters  | `adapters/security/` (Argon2id, JWT), `adapters/database/repositories/`                                         |
| HTTP      | `api/auth/` (routes, bodies, cookie, problems), `api/problems.py`                                               |

The use cases are tested on in-memory doubles (`tests/application/auth/fakes.py`), the routes on the same doubles (`tests/api/auth/test_routes.py`), then the whole cycle on Postgres (`tests/api/auth/test_database.py`).

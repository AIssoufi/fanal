# Demo

Fanal is a technical demo: a visitor tries it on the Maison Lumen workspace, without an account of their own. [Demo data](database.md#demo-data) describes what the workspace holds.

## Demo session

`POST /auth/demo` opens a session of the shared demo account, Visiteur Démo (`demo@maisonlumen.fr`), without a password. The button « Essayer la démo » of the sign-in page will call it (T21c). The account is an editor of Maison Lumen whose posts need no review: a visitor writes, schedules and publishes, but sees neither the posts to review nor the team settings, which only an admin reaches.

- **One account for every visitor**: each call opens a session of its own, which ends with the browser or after 12 hours without activity, like a sign-in without « Rester connecté ». The reset of the night closes them all.
- **Locked**: nobody may lock the other visitors out. A change of the address or of the password answers 403 `demo-account-locked`, and a password reset request for its address sends nothing. Its name and time zone still change, until the next reset.
- **Rotation**: a replaced refresh token that comes back closes only its own session, not those of the other visitors ([Authentication](authentication.md#tokens-and-sessions)).
- **Limit**: an IP address may open 10 demo sessions an hour, then 429. Each session keeps a refresh token in the database until the reset.
- **Missing demo**: before the first seed, the route answers 503 `demo-unavailable`.
- Like every member of the demo, the account has no password: `POST /auth/login` never opens it.

## Nightly reset

Cloud Scheduler calls `POST /internal/demo-reset` each night, with the same check of the caller as `POST /internal/dispatch` ([Queue of jobs](queue.md#route)): an OpenID Connect token of Cloud Scheduler in production, `INTERNAL_SECRET` on a developer's machine, 401 otherwise. Its job is created with the deployments (T05c).

The route runs the seed of `pnpm api:seed` as of the time of the call, in the transaction of the request, which it commits:

- what visitors changed goes away, and the posts of the catalog move to the days around the current one;
- a visitor signed in to the demo is signed out, since their sessions go with the demo users;
- the answer counts what the new workspace holds: `{"members": 4, "accounts": 5, "posts": 30}`.

On a developer's machine, `pnpm api:seed` does the same, or `curl -X POST -H "Authorization: Bearer $INTERNAL_SECRET" http://localhost:8000/internal/demo-reset`.

## No real delivery

Nothing leaves Fanal from the demo workspace:

- **E-mails**: none is delivered yet: the dispatcher writes them in the logs until Resend comes (T05c). From then on, no e-mail may go to the demo addresses (`@maisonlumen.fr`), which the demo owns: the delivery has to leave them out.
- **Posts**: the Simulator publishes on every network, and the social accounts of the demo have no tokens. A real connector (T18, T24) has to leave the accounts of the demo on the Simulator.

## Code

| File                                                        | Role                                                                       |
| ----------------------------------------------------------- | -------------------------------------------------------------------------- |
| `apps/api/src/fanal/application/demo/reset_demo.py`         | Use case: replaces the demo as of now, then commits                        |
| `apps/api/src/fanal/application/demo/ports.py`              | `DemoWorkspace`, `DemoServices` and `DemoSummary`                          |
| `apps/api/src/fanal/adapters/database/repositories/demo.py` | `SqlDemoWorkspace`: runs `seed_demo` on the async session, with `run_sync` |
| `apps/api/src/fanal/api/internal/router.py`                 | `POST /internal/demo-reset`                                                |
| `apps/api/src/fanal/domain/demo.py`                         | The shared account: its address, its name, `is_demo_visitor`               |
| `apps/api/src/fanal/application/auth/demo_session.py`       | Use case: opens a session of the shared account                            |
| `apps/api/src/fanal/api/auth/router.py`                     | `POST /auth/demo`                                                          |

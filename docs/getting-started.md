# Getting started

## Prerequisites

| Tool    | Version                                | Install                                |
| ------- | -------------------------------------- | -------------------------------------- |
| Node.js | 26 (`.nvmrc`)                          | `nvm install && nvm use`               |
| pnpm    | 9 (`packageManager` in `package.json`) | `npm install --global`, see below      |
| uv      | 0.13 or later                          | `brew install uv`                      |
| Python  | 3.13 (`apps/api/.python-version`)      | downloaded by uv on first run          |
| Docker  | with Compose                           | Docker Desktop, for the local database |

## Install

```bash
git clone git@github.com:AIssoufi/fanal.git
cd fanal
nvm install && nvm use
npm install --global "$(node -p 'require("./package.json").packageManager')"
pnpm install
(cd apps/api && uv sync)
```

npm installs pnpm at the version that `packageManager` names, once for each version of Node that nvm installs.

`uv run` also installs the API dependencies on its first call, so the last line is optional.

To run the user journeys (`pnpm e2e`), also download the Chromium of Playwright: `pnpm e2e:install`. They call the real API, on a database of their own next to the local one: start it first with `docker compose up -d db`.

## Configuration

Each app has a `.env.example` with placeholder values. Copy it, then adjust:

| File                    | Copy to               | Variables                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------- | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/.env.example` | `apps/web/.env.local` | `VITE_API_URL`, `VITE_API_MOCKS`, `VITE_SENTRY_DSN`, `VITE_SENTRY_ENVIRONMENT`                                                                                                                                                                                                                                                                                                                                                                                                                |
| `apps/api/.env.example` | `apps/api/.env`       | `DATABASE_URL`, `CORS_ORIGINS`, `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, `DEMO_RESET_HEARTBEAT_URL` (left empty: no signal), `JWT_SECRET`, `TOKEN_ENCRYPTION_KEY`, `WEB_APP_URL`, `MEDIA_FOLDER`, the five `R2_` settings (left empty: the media stay on the disk), `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (left empty: no sign-in with Google), `SIMULATOR_LATENCY_MS`, `SIMULATOR_FAILURE_RATE`, `SIGNUPS_PER_HOUR`, `INTERNAL_SECRET`, `SCHEDULER_AUDIENCE`, `SCHEDULER_SERVICE_ACCOUNT` |

The `.env` files are ignored by Git. Never commit a real secret. Leave the Sentry DSNs empty: no error is sent from a local machine ([Deployment](deployment.md#error-tracking)). Leave `JWT_SECRET` empty too: the API then draws a signing key at each start ([Authentication](authentication.md#settings)); and `TOKEN_ENCRYPTION_KEY`, whose key the API draws the same way ([Social accounts](accounts.md#encryption-of-the-tokens)).

## Run

| What                  | Command                   | Address                                               |
| --------------------- | ------------------------- | ----------------------------------------------------- |
| Web app and Storybook | `pnpm dev`                | http://localhost:5173 and http://localhost:6006       |
| API                   | `pnpm api:dev`            | http://localhost:8000, Swagger on `/docs`             |
| Database              | `docker compose up -d db` | `localhost:5432`, database, user and password `fanal` |

`pnpm dev` starts the `dev` script of every workspace in parallel: the web app and the Storybook of the UI kit.

In development, the web app answers its API requests with the mocks of `apps/web/src/mocks` (MSW), so it runs without the API: sign in with the demo account, `camille@maisonlumen.fr` and `Lanterne2026` ([Authentication](authentication.md#web-app)). Set `VITE_API_MOCKS=off` in `apps/web/.env.local` to call the API of `pnpm api:dev` instead: the `CORS_ORIGINS` of `apps/api/.env` lets the browser read its answers.

As it starts, the web app writes the health of the API in the browser console, such as `Fanal API http://localhost:8000: ok`, or a warning when the API does not answer.

The database credentials are local defaults. Override them with `POSTGRES_*` variables in a root `.env` file. Then create the tables from `apps/api`: `uv run alembic upgrade head`, with `DATABASE_URL` in `apps/api/.env` ([Database](database.md#migrations)), and fill the demo workspace, Maison Lumen, with `pnpm api:seed` ([Demo data](database.md#demo-data)).

Next: [Commands](commands.md) and [Tests](testing.md).

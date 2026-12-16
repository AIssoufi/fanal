# Commands

Run them from the repository root.

## Web and packages

| Command            | Purpose                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------- |
| `pnpm install`     | Install the dependencies of every workspace                                                 |
| `pnpm dev`         | Start the `dev` script of every workspace in parallel                                       |
| `pnpm build`       | Build every workspace that has a `build` script                                             |
| `pnpm lint`        | ESLint with no warning allowed, then Prettier in check mode                                 |
| `pnpm format`      | Format the files with Prettier                                                              |
| `pnpm typecheck`   | TypeScript strict check of the root configs and every workspace                             |
| `pnpm test`        | Run the Vitest tests of every workspace once                                                |
| `pnpm test:watch`  | Run Vitest in watch mode                                                                    |
| `pnpm e2e`         | Start the API on a database of the demo alone, serve the web app build and run the journeys |
| `pnpm e2e:install` | Download the Chromium of Playwright, once and after each Playwright update                  |

To target one workspace, filter it: `pnpm --filter @fanal/web <script>`. The web app also has `preview`, to serve its production build.

## Design tokens

| Command                                | Purpose                                                           |
| -------------------------------------- | ----------------------------------------------------------------- |
| `pnpm --filter @fanal/tokens generate` | Regenerate the theme values from `docs/design-system/tokens.json` |

Run it after any change to `tokens.json`, and commit the generated module: a test fails while it is out of date. `pnpm build` runs it first.

`python3 docs/maquettes/check_tokens.py` checks that the mockups use only the colors, text sizes, spacings and radii of `tokens.json`, and exits with 1 otherwise. It needs no dependency, and the CI runs it on every pull request ([CI](ci.md)).

## npm packages

| Command                                     | Purpose                                                                                                              |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @fanal/tokens build:package` | Build the published `@fanal/tokens` in `packages/tokens/dist`: JavaScript, theme CSS, types                          |
| `pnpm --filter @fanal/ui build:package`     | Build the published `@fanal/ui` in `packages/ui/dist`, from the build of `@fanal/tokens`                             |
| `pnpm packages:check`                       | Pack both packages, check the tarballs, then install them in an app outside the monorepo that type-checks and builds |
| `pnpm packages:check --tarballs <folder>`   | The same, then keep the checked tarballs in that empty folder, for their publication                                 |
| `pnpm packages:check --registry`            | Check a publication: install from npm the versions of their `package.json`, with their signatures and provenance     |
| `pnpm packages:publish <folder>`            | Publish the released versions of the tarballs of that folder on npm; run by the Release Please workflow              |

`pnpm packages:check` needs the npm registry, for React, TypeScript and Vite, and takes about 20 seconds. `pnpm packages:publish` needs npm 11.15 or later, and only publishes from the CI. Details in [CI and releases](ci.md#npm-packages).

## API

| Command              | Same as, from `apps/api`                              | Purpose                                  |
| -------------------- | ----------------------------------------------------- | ---------------------------------------- |
| `pnpm api:dev`       | `uv run fastapi dev src/fanal/main.py`                | Start the API with reload on port 8000   |
| `pnpm api:lint`      | `uv run ruff check . && uv run ruff format --check .` | Lint and check the formatting            |
| `pnpm api:typecheck` | `uv run mypy`                                         | mypy strict on the sources and the tests |
| `pnpm api:test`      | `uv run pytest`                                       | Run the API tests                        |
| `pnpm api:seed`      | `uv run fanal seed`                                   | Replace the demo workspace, Maison Lumen |

`uv run fanal dispatch` runs the jobs that are due in the database of `DATABASE_URL`, as `POST /internal/dispatch` does at the time of each job in production ([Queue of jobs](queue.md)): it publishes the scheduled posts through the Simulator and sends the e-mails, such as a password reset link. Without `RESEND_API_KEY`, as on a developer's machine, it writes the e-mails in the logs ([Authentication](authentication.md#password-reset)); it exits with 1 when a job fails for good.

`uv run fanal collect-stats` asks the Simulator for the figures of the day before, in UTC, of each post published in the 90 days up to it, and keeps them in `stats_daily`, as `POST /internal/collect-stats` does each morning in production ([Statistics](stats.md)); `--day 2026-12-02` collects another day. It exits with 1 when a network does not give some.

`uv run fanal preview-emails` writes the seven e-mails, in HTML, in plain text and as MIME messages, in `apps/api/email-previews`, ignored by git, to read them in a browser or a mail client ([E-mails](emails.md#preview)).

`uv run fanal token-key` prints a new random key for `TOKEN_ENCRYPTION_KEY`, which encrypts the tokens of the social networks ([Social accounts](accounts.md#encryption-of-the-tokens)).

`uv run fanal recreate-database` drops the database of `DATABASE_URL`, then creates it empty. It refuses any database whose name does not end with `_e2e`: the user journeys run it on theirs ([Tests](testing.md#writing-user-journeys)).

The migrations of the database run with Alembic, from `apps/api`: see [Database](database.md#migrations). The main one is `uv run alembic upgrade head`.

`pnpm api:seed` writes to the database of `DATABASE_URL`, once its migrations are applied, and dates the posts from the current time. `uv run fanal seed --now 2026-12-03T08:00+01:00` dates them from another time instead: that one gives the data of the mockups ([Demo data](database.md#demo-data)).

Format the Python code with `uv run ruff format .` from `apps/api`.

## API image and deployment

| Command                                                                                  | Purpose                                                                                                      |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `docker build --tag fanal-api apps/api`                                                  | Build the production image of the API                                                                        |
| `infra/check-api-image.sh fanal-api`                                                     | Start the image with another `PORT`, check `/health` and that it does not run as root                        |
| `GCP_PROJECT_ID=<project> infra/deploy-api.sh --dry-run`                                 | Print the commands that build, push and deploy the API on Cloud Run                                          |
| `GCP_PROJECT_ID=<project> infra/setup-wif.sh --dry-run`                                  | Print the one-time setup of Google Cloud, to review before Adam runs it                                      |
| `GCP_PROJECT_ID=<project> infra/setup-scheduler.sh --dry-run`                            | Print the creation of the three jobs of Cloud Scheduler and of their service account                         |
| `GCP_PROJECT_ID=<project> infra/setup-cloud-tasks.sh --dry-run`                          | Print the creation of the queue of Cloud Tasks that wakes the dispatcher, and of the rights of the API on it |
| `GCP_PROJECT_ID=<project> infra/map-api-domain.sh --dry-run`                             | Print the mapping of `api.fanal.issoufi.fr` to the Cloud Run service                                         |
| `PAGES_PROJECT=fanal-web PAGES_DIRECTORY=apps/web/dist infra/deploy-pages.sh --dry-run`  | Print the upload of a built site to Cloudflare Pages                                                         |
| `NEON_PROJECT_ID=<project> PULL_REQUEST=<number> infra/neon-branch.sh prepare --dry-run` | Print the requests that copy `main` into the branch of Neon of a pull request (`delete`: that delete it)     |
| `pnpm --filter @fanal/web build:mocks`                                                   | Build the web app that answers with the mocks of the API, as the previews of the pull requests               |

The workflow `.github/workflows/deploy.yml` deploys `main`, `.github/workflows/preview.yml` each pull request, and `.github/workflows/neon-branch.yml` migrates the branch of Neon of each pull request: details in [Deployment](deployment.md).

## API types

| Command                                    | Purpose                                                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `pnpm api:types`                           | Write the OpenAPI document of the API to `apps/api/openapi.json`, then regenerate `apps/web/src/api/schema.d.ts` from it |
| `pnpm api:types:check`                     | Run `pnpm api:types`, then fail when either file differs from the one in the git index                                   |
| `pnpm --filter @fanal/web api:types:check` | Fail when `schema.d.ts` no longer matches `openapi.json`                                                                 |

Run `pnpm api:types` after any change to a route or a schema of the API, and commit both files. The export needs no running API, and replaces `openapi.json` only once it succeeded (`python -m fanal.openapi --output openapi.json`): a failed export leaves the file as it was. Before a push, `pnpm api:types:check` fails while either file is out of date or not staged yet, and leaves the regenerated files in place, ready to commit. A pytest test fails while `openapi.json` is out of date, and the CI runs the check of `schema.d.ts`. The web app calls the API only through the client typed by `schema.d.ts`, so a route that changes breaks its build.

## Database

| Command                   | Purpose                             |
| ------------------------- | ----------------------------------- |
| `docker compose up -d db` | Start Postgres 16 in the background |
| `docker compose down`     | Stop it, keeping the data volume    |
| `docker compose down -v`  | Stop it and delete its data         |

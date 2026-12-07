# Continuous integration and releases

## CI workflow

`.github/workflows/ci.yml` runs on every pull request and on each push to `main`. A new push cancels the run in progress.

| Job | Steps                                                                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Web | check of the mockups against the design tokens, pnpm install from the lockfile (cached), API types check, lint, typecheck, Vitest, build, check that the web app holds no mocks                              |
| E2E | pnpm install from the lockfile (cached), uv sync from the lockfile (cached), headless Chromium, Postgres 16, Playwright journeys against the production build and the API                                    |
| API | uv sync from the lockfile (cached), Ruff, Ruff format check, mypy, Alembic migrations and `alembic check`, pytest with the database tests, Postgres 16, Docker image build and check, ShellCheck of `infra/` |

- The three jobs must pass before a pull request can be merged into `main`, and so must « Neon migrations », the migrations of the pull request on its branch of Neon (see below).
- The Web job starts with `python3 docs/maquettes/check_tokens.py`, which fails when a mockup uses a color, text size, spacing or radius that `docs/design-system/tokens.json` lacks. It runs on every pull request, not only when the mockups or the tokens change: it takes under a second, and a job skipped by a path filter would leave its required check waiting.
- The E2E job starts a throwaway Postgres 16 service, like the API job. The journeys empty and migrate their own database next to it, `fanal_e2e`, start the API on it, then build and serve the web app for that API ([Tests](testing.md#writing-user-journeys)).
- When a journey fails, the E2E job uploads the Playwright report, with the trace and the screenshot of each failure, as the `playwright-report` artifact, kept 7 days.
- The API job starts a throwaway Postgres 16 service and exposes it as `DATABASE_URL`. The migrations run on it, then `alembic check` fails if the models hold a change that no migration makes. The database tests create their own databases next to it ([Database](database.md#database-tests)).
- The API job builds the production image of the API, then `infra/check-api-image.sh` starts it as Cloud Run does and checks `/health` ([Deployment](deployment.md)).
- The Web job checks that the production build of the web app holds no service worker of the mocks: only a build of the `mocks` mode, the one of the previews, writes it ([Deployment](deployment.md#pull-request-previews)).
- Actions are pinned to a commit SHA, with their version in a comment. To update one, replace both.

## Deployment and previews

Three more workflows deploy Fanal or prepare its deployment ([Deployment](deployment.md#workflows)):

- `.github/workflows/deploy.yml` deploys `main` once its CI passed: migrations, API on Cloud Run, web app and Storybook on Cloudflare Pages.
- `.github/workflows/preview.yml` deploys each pull request of the repository as previews of Cloudflare Pages, and comments their addresses. Its check is not required to merge.
- `.github/workflows/neon-branch.yml` gives each pull request of the repository its branch of Neon, a copy of the database of production, runs the migrations of the pull request on it at each push, and deletes it when the pull request closes ([Database](database.md#branch-of-each-pull-request)). Its « Neon migrations » check is required to merge, its deletion job is not.

## Releases

[release-please](https://github.com/googleapis/release-please) versions four components separately:

| Component | Folder            | Type   | Tag example     |
| --------- | ----------------- | ------ | --------------- |
| web       | `apps/web`        | Node   | `web-v0.2.0`    |
| ui        | `packages/ui`     | Node   | `ui-v0.2.0`     |
| tokens    | `packages/tokens` | Node   | `tokens-v0.2.0` |
| api       | `apps/api`        | Python | `api-v0.2.0`    |

- After each push to `main`, it opens or updates one release pull request with the new versions and changelogs.
- Merging that pull request creates the tags and the GitHub releases. Nothing is published to npm or PyPI.
- Versions follow the commit types: `fix` bumps the patch, `feat` the minor; before 1.0, a breaking change bumps the minor.
- The API version is also written to `apps/api/uv.lock`, so `uv sync --locked` keeps passing, and to `apps/api/openapi.json`, so its pytest check keeps passing. release-please rewrites that document with `JSON.stringify`, which writes `0.0` as `0`: the API writes its whole numbers the same way (`as_javascript_numbers` in `fanal/openapi.py`), so the version is the only change.
- The changelogs that release-please writes, `CHANGELOG.md` in each folder, are left out of Prettier (`.prettierignore`): their format is release-please's.
- Configuration: `release-please-config.json` and `.release-please-manifest.json`.

### Token

The workflow needs a fine-grained personal access token in the `RELEASE_PLEASE_TOKEN` Actions secret. Without it, it only prints a notice. A pull request opened with the default token would not trigger the CI, so the release pull request could never be merged.

1. GitHub, Settings, Developer settings, Fine-grained tokens: generate a token.
2. Repository access: only `AIssoufi/fanal`. Permissions: Contents and Pull requests, read and write.
3. Repository, Settings, Secrets and variables, Actions: add it as `RELEASE_PLEASE_TOKEN`.

## Merging

Merge with a merge commit. Its body holds the pull request title, so that title must not be a conventional commit (see [Conventions](conventions.md#git)), or release-please would count the change twice.

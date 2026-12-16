# Continuous integration and releases

## CI workflow

`.github/workflows/ci.yml` runs on every pull request and on each push to `main`. A new push cancels the run in progress.

| Job      | Steps                                                                                                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Web      | check of the mockups against the design tokens, pnpm install from the lockfile (cached), API types check, lint, typecheck, Vitest, build, check that the web app holds no mocks                              |
| E2E      | pnpm install from the lockfile (cached), uv sync from the lockfile (cached), headless Chromium, Postgres 16, Playwright journeys against the production build and the API                                    |
| API      | uv sync from the lockfile (cached), Ruff, Ruff format check, mypy, Alembic migrations and `alembic check`, pytest with the database tests, Postgres 16, Docker image build and check, ShellCheck of `infra/` |
| Packages | pnpm install from the lockfile (cached), `pnpm packages:check`: the npm packages packed, checked, then installed and built in an app outside the monorepo                                                    |

- The three jobs Web, E2E and API must pass before a pull request can be merged into `main`, and so must « Neon migrations », the migrations of the pull request on its branch of Neon (see below).
- The Web job starts with `python3 docs/maquettes/check_tokens.py`, which fails when a mockup uses a color, text size, spacing or radius that `docs/design-system/tokens.json` lacks. It runs on every pull request, not only when the mockups or the tokens change: it takes under a second, and a job skipped by a path filter would leave its required check waiting.
- The E2E job starts a throwaway Postgres 16 service, like the API job. The journeys empty and migrate their own database next to it, `fanal_e2e`, start the API on it, then build and serve the web app for that API ([Tests](testing.md#writing-user-journeys)).
- The E2E job downloads the headless Chromium of Playwright at each run, without a cache. A cache of `~/.cache/ms-playwright` was tried in #187 and measured slower: restoring its 114 MB took 6 s, against 3 s to download the browser from the CDN of Playwright. The install step costs mostly through apt (`--with-deps`), which stays so that the fonts of the journeys do not change.
- When a journey fails, the E2E job uploads the Playwright report, with the trace and the screenshot of each failure, as the `playwright-report` artifact, kept 7 days.
- The API job starts a throwaway Postgres 16 service and exposes it as `DATABASE_URL`. The migrations run on it, then `alembic check` fails if the models hold a change that no migration makes. The database tests create their own databases next to it ([Database](database.md#database-tests)).
- The API job builds the production image of the API, then `infra/check-api-image.sh` starts it as Cloud Run does and checks `/health` ([Deployment](deployment.md)).
- The Web job checks that the production build of the web app holds no service worker of the mocks: only a build of the `mocks` mode, the one of the previews, writes it ([Deployment](deployment.md#pull-request-previews)).
- The Packages job checks that `@fanal/tokens` and `@fanal/ui` still work once published ([npm packages](#npm-packages)). Its check is not required to merge yet.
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
- Merging that pull request creates the tags and the GitHub releases. Nothing is published to npm or PyPI yet: `@fanal/tokens` and `@fanal/ui` are ready for it, and issue #136 publishes them at each of their releases ([npm packages](#npm-packages)).
- Versions follow the commit types: `fix` bumps the patch, `feat` the minor; before 1.0, a breaking change bumps the minor.
- The API version is also written to `apps/api/uv.lock`, so `uv sync --locked` keeps passing, and to `apps/api/openapi.json`, so its pytest check keeps passing. release-please rewrites that document with `JSON.stringify`, which writes `0.0` as `0`: the API writes its whole numbers the same way (`as_javascript_numbers` in `fanal/openapi.py`), so the version is the only change.
- The changelogs that release-please writes, `CHANGELOG.md` in each folder, are left out of Prettier (`.prettierignore`): their format is release-please's.
- Configuration: `release-please-config.json` and `.release-please-manifest.json`.

### Token

The workflow needs a fine-grained personal access token in the `RELEASE_PLEASE_TOKEN` Actions secret. Without it, it only prints a notice. A pull request opened with the default token would not trigger the CI, so the release pull request could never be merged.

1. GitHub, Settings, Developer settings, Fine-grained tokens: generate a token.
2. Repository access: only `AIssoufi/fanal`. Permissions: Contents and Pull requests, read and write.
3. Repository, Settings, Secrets and variables, Actions: add it as `RELEASE_PLEASE_TOKEN`.

## npm packages

`@fanal/tokens` and `@fanal/ui` can be published on npm, under the PolyForm Noncommercial license of the repository ([ADR 0011](adr/0011-npm-packages-with-release-please.md)). Their readmes, `packages/*/README.md`, become their pages on npm: they tell an app how to install and set them up.

- In the repository, their entry points stay their TypeScript and vanilla-extract sources, which the web app and Storybook compile. Each package also has a library build, `pnpm --filter <package> build:package`, which writes plain JavaScript, CSS and type declarations to `dist/` (`vite.package.config.ts`, `tsconfig.package.json`).
- `pnpm pack` and `pnpm publish` run that build first (`prepack`), replace the entry points with the ones of `dist/` (`publishConfig.exports`), turn `workspace:^` into the version of `@fanal/tokens`, and copy the `LICENSE` of the repository into the tarball. A tarball holds only `dist/`, `package.json`, `README.md` and `LICENSE`.
- The build of `@fanal/ui` reads the one of `@fanal/tokens` rather than its sources: compiled twice, the theme contract would get other CSS variable names in each package, and the components would read variables that the published theme never declares. So build `@fanal/tokens` first; `pnpm packages:check` does.
- The library build of Vite does not import the CSS from the JavaScript: an app imports `@fanal/tokens/theme.css` and `@fanal/ui/components.css` itself, and `@fanal/ui/global.css` for the reset.
- `pnpm packages:check` packs both packages into a temporary folder and checks each tarball: no source or test, no `workspace:` range, every export present. It then writes an app outside the monorepo, installs the tarballs with npm (React, TypeScript and Vite come from the registry), type-checks it against their declarations with `skipLibCheck` off, builds it with Vite, and fails when its CSS reads a variable it never declares, lacks the light theme or bundled no font. On a failure, the folder of the check stays on disk. The Packages job of the CI runs it on every pull request.

## Merging

Merge with a merge commit. Its body holds the pull request title, so that title must not be a conventional commit (see [Conventions](conventions.md#git)), or release-please would count the change twice.

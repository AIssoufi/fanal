# Continuous integration and releases

## CI workflow

`.github/workflows/ci.yml` runs on every pull request and on each push to `main`. A new push cancels the run in progress.

| Job      | Steps                                                                                                                                                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Web      | check of the mockups against the design tokens, pnpm install from the lockfile (cached), API types check, lint, typecheck, Vitest, build, check that the web app holds no mocks                              |
| E2E      | pnpm install from the lockfile (cached), uv sync from the lockfile (cached), headless Chromium, Postgres 16, Playwright journeys against the production build and the API                                    |
| API      | uv sync from the lockfile (cached), Ruff, Ruff format check, mypy, Alembic migrations and `alembic check`, pytest with the database tests, Postgres 16, Docker image build and check, ShellCheck of `infra/` |
| Packages | pnpm install from the lockfile (cached), `pnpm packages:check`: the npm packages packed, checked, then installed and built in an app outside the monorepo                                                    |

- The four jobs Web, E2E, API and Packages must pass before a pull request can be merged into `main`, and so must « Neon migrations », the migrations of the pull request on its branch of Neon (see below).
- The Web job starts with `python3 docs/maquettes/check_tokens.py`, which fails when a mockup uses a color, text size, spacing or radius that `docs/design-system/tokens.json` lacks. It runs on every pull request, not only when the mockups or the tokens change: it takes under a second, and a job skipped by a path filter would leave its required check waiting.
- The E2E job starts a throwaway Postgres 16 service, like the API job. The journeys empty and migrate their own database next to it, `fanal_e2e`, start the API on it, then build and serve the web app for that API ([Tests](testing.md#writing-user-journeys)).
- The E2E job downloads the headless Chromium of Playwright at each run, without a cache. A cache of `~/.cache/ms-playwright` was tried in #187 and measured slower: restoring its 114 MB took 6 s, against 3 s to download the browser from the CDN of Playwright. The install step costs mostly through apt (`--with-deps`), which stays so that the fonts of the journeys do not change.
- When a journey fails, the E2E job uploads the Playwright report, with the trace and the screenshot of each failure, as the `playwright-report` artifact, kept 7 days.
- The API job starts a throwaway Postgres 16 service and exposes it as `DATABASE_URL`. The migrations run on it, then `alembic check` fails if the models hold a change that no migration makes. The database tests create their own databases next to it ([Database](database.md#database-tests)).
- The API job builds the production image of the API, then `infra/check-api-image.sh` starts it as Cloud Run does and checks `/health` ([Deployment](deployment.md)).
- The Web job checks that the production build of the web app holds no service worker of the mocks: only a build of the `mocks` mode, the one of the previews, writes it ([Deployment](deployment.md#pull-request-previews)).
- The Packages job checks that `@fanal/tokens` and `@fanal/ui` still work once published ([npm packages](#npm-packages)). Its check is required to merge since 16 December 2026, a decision of Adam (#136).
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
- Merging that pull request creates the tags and the GitHub releases. A release of `tokens` or `ui` then publishes the package on npm ([npm packages](#npm-packages)). Nothing is published to PyPI.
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

`@fanal/tokens` and `@fanal/ui` are published on npm at each of their releases, under the PolyForm Strict license of the repository ([ADR 0011](adr/0011-npm-packages-with-release-please.md), [ADR 0013](adr/0013-polyform-strict-license.md)). Their readmes, `packages/*/README.md`, become their pages on npm: they tell an app how to install and set them up.

- In the repository, their entry points stay their TypeScript and vanilla-extract sources, which the web app and Storybook compile. Each package also has a library build, `pnpm --filter <package> build:package`, which writes plain JavaScript, CSS and type declarations to `dist/` (`vite.package.config.ts`, `tsconfig.package.json`).
- `pnpm pack` and `pnpm publish` run that build first (`prepack`), replace the entry points with the ones of `dist/` (`publishConfig.exports`), turn `workspace:^` into the version of `@fanal/tokens`, and copy the `LICENSE` of the repository into the tarball. A tarball holds only `dist/`, `package.json`, `README.md` and `LICENSE`.
- The build of `@fanal/ui` reads the one of `@fanal/tokens` rather than its sources: compiled twice, the theme contract would get other CSS variable names in each package, and the components would read variables that the published theme never declares. So build `@fanal/tokens` first; `pnpm packages:check` does.
- The library build of Vite does not import the CSS from the JavaScript: an app imports `@fanal/tokens/theme.css` and `@fanal/ui/components.css` itself, and `@fanal/ui/global.css` for the reset.
- `pnpm packages:check` packs both packages into a temporary folder and checks each tarball: no source or test, no `workspace:` range, every export present. It then writes an app outside the monorepo, installs the tarballs with npm (React, TypeScript and Vite come from the registry), type-checks it against their declarations with `skipLibCheck` off, builds it with Vite, and fails when its CSS reads a variable it never declares, lacks the light theme or bundled no font. On a failure, the folder of the check stays on disk. The Packages job of the CI runs it on every pull request.
- `pnpm packages:check --tarballs <folder>` then keeps the checked tarballs in that empty folder: the publication sends those very files.
- `pnpm packages:check --registry` checks a publication: it waits until the registry shows the versions that the `package.json` of the packages give, the same app installs them from npm, `npm audit signatures` verifies their signatures, each one must carry a provenance attestation, then the app type-checks and builds.
- That wait exists because npm processes a version for a few minutes after it accepted it (4 minutes for 0.3.0), and its cache can serve the old answer for 5 more. The check looks every 20 seconds, for 15 minutes at most, both packages together (`REGISTRY_WAIT_LIMIT_MS`, which must fit in the `timeout-minutes` of the `npm` job). A registry that cannot answer for a moment (network, timeout, 429, 5xx) counts as one more look. Past the limit, the check fails and names the missing versions. Any other failure (install, signature, provenance, types, build) ends it at once.
- The scripts live in `scripts/npm-packages/`: `check.ts` for `pnpm packages:check`, `publish.ts` for `pnpm packages:publish`.

### Publication

The `npm` job of `.github/workflows/release-please.yml` runs after release-please when it releases `tokens` or `ui`, and when the workflow is run by hand:

1. `pnpm packages:check --tarballs` packs and checks both packages, and keeps the tarballs that passed.
2. `pnpm packages:publish` takes `@fanal/tokens`, then `@fanal/ui`. It skips a version that release-please has not tagged, or that npm already has, and stops when the checkout is not the commit of the release. It stages the first version of a package (`npm stage publish`): npm creates the package, with a `0.0.0-stage` placeholder version, and the version waits for the approval of a maintainer with 2FA; without a token, npm now refuses it (below). It publishes the next versions at once (`npm publish`). Each one carries a provenance attestation, signed from the job. The first failure stops the job, so `@fanal/ui` never goes without its `@fanal/tokens`.
3. Once both versions are sent, `pnpm packages:check --registry` waits until npm shows them, then checks them.

npm authenticates only through the trusted publishing of each package: the job holds `id-token: write`, and npm exchanges the OIDC token of GitHub for a short-lived token of npm, with no secret. The job reads no npm token (#196). npm only trusts a workflow for a package that already exists, so the first versions of `@fanal/tokens` and `@fanal/ui` (0.2.0) were staged with a token instead: `NPM_TOKEN`, a granular token that could only stage. It served that once, then was revoked and the secret deleted on 16 December 2026. The job therefore cannot publish the first version of a new package: npm refuses it, and `pnpm packages:publish` says so.

The job installs npm 12.2.3: staging needs npm 11.15 or later, and the npm that comes with Node 26 (11.21.3 with Node 26.15.1) changes with each version of Node, so the job pins its own. It uses no cache, so what it publishes comes from the lockfile alone.

### First publication

Decisions of Adam of 16 December 2026 (#136). Steps 1 to 5 were done on 16 December 2026: `@fanal/tokens` and `@fanal/ui` 0.2.0 are public. The token of step 1 served once, for that staging, and no longer exists. Since then the `npm` job reads no token (#196). Step 6 is still to do.

1. **Adam, on npmjs.com** (Access Tokens, Generate New Token, Granular Access Token), created a token named `fanal-first-stage`: expiration 7 days (Custom), Packages and scopes « Read and write (stage only) » on the `@fanal` scope alone, Organizations « No access », « Bypass two-factor authentication » unchecked. It could only stage: nothing went public without an approval with 2FA. He stored it himself, with a masked input, as the `NPM_TOKEN` secret.
2. **The release pull request** that released `tokens` and `ui` (« chore: release main ») was merged. Its `npm` job staged `@fanal/tokens` and `@fanal/ui` 0.2.0 with that token, with provenance.
3. **Adam** approved the two staged versions with 2FA.
4. **The super master** ran the workflow on the tag of the release (`gh workflow run release-please.yml --ref tokens-v0.2.0`). Both versions were public, so the job published nothing and checked them from the registry: the check of the first publication.
5. **Adam** revoked `fanal-first-stage` on npmjs.com, and the `NPM_TOKEN` secret was deleted from the repository.
6. **Adam, right before merging the next release pull request that releases `tokens` or `ui`**, not earlier: a trusted publisher that no publication used within 2 days of its creation expires. For each package that this pull request releases: `npm trust github @fanal/<package> --file release-please.yml --repo AIssoufi/fanal --allow-publish --allow-stage-publish` (npm 11.15 or later, 2FA), or the Trusted publisher form of the settings of the package on npmjs.com. Then the release pull request is merged the same day: its `npm` job publishes through OIDC, which validates the trusted publisher for good. A package that this release leaves out gets its trusted publisher in the same way before its own next release.

### Next releases

- A release of `tokens` or `ui` publishes the new version at once through OIDC, with provenance, then checks it from the registry.
- When npm refuses a publication, the trusted publisher of the package is missing or expired: `npm trust list @fanal/<package>`; an expired one is removed with `npm trust revoke @fanal/<package> --id <id>` and created again, as in step 6, right before the job runs again.
- To run the publication again, run the workflow on the tag of the release: `gh workflow run release-please.yml --ref <component>-v<version>`. It publishes only what npm lacks, from the commit of the release; run on `main` once later commits landed, it stops.
- When the check says that npm accepted a version but does not show it yet, wait until `npm view @fanal/<package>@<version> version` prints it, then run the job again: it skips the published versions and only checks them. Run again too early, `pnpm packages:publish` does not see the version and sends it a second time. That does no harm, since npm never replaces a published version: it refuses, and the job fails until npm shows the version.
- npm refuses a version that is already staged: approve it, or reject it (`npm stage reject <id>`), before running again.

## Merging

Merge with a merge commit. Its body holds the pull request title, so that title must not be a conventional commit (see [Conventions](conventions.md#git)), or release-please would count the change twice.

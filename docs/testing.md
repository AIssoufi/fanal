# Tests

## Where they live

| Scope                   | Tools                                               | Location and naming                                                                                                   | Command         |
| ----------------------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------- |
| Web components and code | Vitest, Testing Library, jsdom, MSW                 | Next to the code: `App/App.test.tsx`                                                                                  | `pnpm test`     |
| Web pages accessibility | Vitest, axe-core, jsdom                             | In the page test: `findAxeViolations(container)`                                                                      | `pnpm test`     |
| UI kit stories          | Vitest, axe-core, jsdom                             | `packages/ui/src/test/stories.a11y.test.tsx`                                                                          | `pnpm test`     |
| UI kit component pages  | Vitest, TypeScript compiler API                     | `packages/ui/src/test/componentDocs.test.ts`                                                                          | `pnpm test`     |
| API                     | pytest, FastAPI `TestClient`                        | `apps/api/tests/`, mirroring `src/fanal/`: `test_*.py`                                                                | `pnpm api:test` |
| API with the database   | pytest, Postgres of `DATABASE_URL`                  | `apps/api/tests/`, marked `database`                                                                                  | `pnpm api:test` |
| User journeys           | Playwright, axe-core, Chromium, the API on Postgres | `apps/web/e2e/`: `navigation.spec.ts`, `auth.spec.ts`, `publishing.spec.ts`, `responsive.spec.ts` (phone and tablet)… | `pnpm e2e`      |

The root `vitest.config.ts` runs every workspace as a Vitest project, each with its own config, and the root `scripts` folder, in Node with the defaults.

Every Storybook story is rendered and checked with axe, in the light and the dark theme, through the decorators of `packages/ui/.storybook/preview.tsx`: a new story is covered without any extra test. jsdom computes no colors, so contrast is checked in Storybook's accessibility panel and in the user journeys, which run in a real browser.

Every component of the « Composants » group has its « Documentation » page (`docs/maquettes/storybook.md`, « Page d’un composant »), drawn from the `parameters.docs` and the `argTypes` of its stories (`componentDocs.test.ts`): the `autodocs` tag, a French description, advice, accessibility lines, a mockup of `docs/maquettes`, tokens of `tokens.json`, and a French `description` in the `argTypes` for each property that the component declares itself. A component, or a property, added without them fails the tests.

The title of every story file and of every documentation page (`.mdx`) must appear in the sidebar order of `packages/ui/.storybook/constants.ts` (`storyOrder.test.ts`): a component or a page added without its place in the order fails the tests. The documentation pages of `packages/ui/src/docs` are React components with their own tests, axe included, and their MDX files only place them in the sidebar.

## Where they run

Locally, run targeted checks, on what the change touches; the full suites run in the [CI](ci.md) on every pull request and every push to `main`.

| Before a push, locally                                                                                             | In the CI                                                      |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| `pnpm exec eslint <files>` and `pnpm exec prettier --check <files>`, on the changed files                          | `pnpm lint`, on every file                                     |
| `pnpm --filter <package> typecheck`, for the changed package                                                       | `pnpm typecheck`, every package                                |
| `pnpm vitest related --run <changed files>`                                                                        | `pnpm test`, every Vitest test                                 |
| `pnpm api:lint`, `pnpm api:typecheck`, and the touched pytest files: `pnpm api:test tests/<file>.py`               | Ruff, mypy, and every pytest test, those of the database too   |
| `pnpm api:types:check`                                                                                             | the pytest check of `openapi.json`, the check of `schema.d.ts` |
| the journey the change adds or touches, alone: `pnpm e2e e2e/<spec>.spec.ts` (Postgres: `docker compose up -d db`) | `pnpm e2e`, every journey                                      |
| `pnpm build`, only when the change can break it: build config, a dependency, an import only the build resolves     | `pnpm build`, the API image, the npm packages                  |

- Outside the CI, which sets `CI` on every runner, Vitest runs 2 workers at most (`vitest.config.ts` and the config of each workspace) and Playwright 1 (`apps/web/playwright.config.ts`): the coding agents share one server of 4 threads. The CI keeps the defaults of both.
- Run the full suites locally, or start Postgres for them, only to reproduce a failure of the CI.
- On the server of the coding agents, a heavy command (a build, a journey, a full suite) goes through `~/.claude/skills/verify-and-merge/scripts/heavy.sh <command>`, which lets only two of them run at once ([Working with the coding agent](coding-agent.md#checks)).

## Writing tests

- Each component ships with its test, in its own folder.
- Import `describe`, `it` and `expect` from `vitest`: globals are off.
- Query the DOM by role and accessible name, as a user would.
- Cover edge cases and bad values, not only the happy path.
- Tests assert the French interface copy word for word, as written in the mockups.
- Render a page with `renderApp({ path })`, and a component with router links with `renderWithRouter({ ui, path })`, both in `apps/web/src/test/router.tsx`.
- Check a page with axe through `findAxeViolations(container)` (`apps/web/src/test/axe.ts`), which lists the violations: expect an empty list.
- Put the browser offline or back online with `setNetwork(isOnline)` (`apps/web/src/test/network.ts`), and restore it with `vi.restoreAllMocks()`. The network state of TanStack Query follows it, and is back online after each test.
- The mocks of the API (MSW, `apps/web/src/mocks/handlers.ts`) answer every request of a test; a request that no handler answers fails the test. To play another answer, replace a handler for this test only: `server.use(http.get(apiUrl('/health'), () => new HttpResponse(null, { status: 500 })))`, with `server` from `mocks/server.ts` and `apiUrl` from `mocks/utils.ts`.
- The mocks of `/auth` know the demo account (`DEMO_ACCOUNT`, `mocks/auth/constants.ts`). Sign the app in without the API with `openTestSession({ accessToken, expiresInMs })`, sign the mocks in alone with `signInOnMocks()`, as after a reload, and count the renewals with `countRefreshRequests()`, all in `apps/web/src/test/session.ts`. The password reset links land in `mockAuthState.resetLinks`, numbered from `mock-reset-1` with the other tokens; the demo account starts with `mock-reset-demo`. The session of the app, the expired one, and the accounts and links of the mocks are reset after each test.
- The pages of a signed-in user open only with a session: call `openTestSession()` before `renderApp({ path })`, or `signInOnMocks()` to have the app restore it. Without either, the app opens the sign-in page. A session that `openTestSession({ expiresInMs: 0 })` opens is refused at the first page, which then shows under the session expired dialog.
- A component or a hook that reads or changes data needs a query client: pass `{ wrapper: createQueryWrapper() }` to `render` or `renderHook` (`apps/web/src/test/query.tsx`). `renderApp` and `renderWithRouter` give one already. Its failed reads are tried again without waiting.
- Start a change (mutation) with `startChange({ queryClient, send })`: it waits while offline, like a change made on a screen, and its promise settles once the API saves or refuses it.
- Timers (toasts, automatic tries) run with `vi.useFakeTimers()` and `vi.advanceTimersByTime()` inside `act()`. To reach the server error page in `App.test.tsx`, add a page title to `brokenPages`: that placeholder page then throws. To have a page read the API instead, add its title to `readingPages`: it then reads the health of the API, which a handler can answer with an error.
- jsdom has no modal dialogs: the test setups of `packages/ui` and `apps/web` (`src/test/setup.ts`) stand in for `showModal()` and `close()`. To test Escape, fire a cancelable `cancel` event on the dialog. jsdom shows the three navigations of the layout, which share their name: check a dialog over a page with `findAxeViolations(dialog)`.
- Sentry never starts in a test: no DSN is set. To check what reaches it, mock `monitoring/errorTracking` (`vi.mock`) and assert the calls of `trackError`.

## Writing API tests

- The `settings` fixture (`apps/api/tests/conftest.py`) gives the default settings, without the environment nor the `.env` file: change a field for one test, such as `settings.cors_origins = [...]`, then build the app with `create_app(settings)`.
- The `client` fixture is a `TestClient` of an app built from those settings.
- `conftest.py` empties `SENTRY_DSN` before anything imports the app, so no test sends an error to Sentry, whatever the `.env` of the developer holds.
- A test that reads or writes the database takes the `session` fixture of `tests/adapters/database/conftest.py`, whose changes are rolled back after it. It needs the database of `DATABASE_URL`: see [Database tests](database.md#database-tests). `make_database` (`tests/conftest.py`) gives a test module a database of its own, such as the one of `tests/api/auth/test_database.py`, whose app commits.
- An async test or fixture runs with the `anyio` marker (`pytestmark = pytest.mark.anyio`), on asyncio.
- A use case is tested on in-memory doubles of its interfaces, such as those of `tests/application/auth/fakes.py`: no database, a clock that moves on demand (`FixedClock.advance`). A route can run on them too, through `app.dependency_overrides`.
- A test of a route that sets the refresh cookie builds its `TestClient` with `base_url="https://testserver"`: over plain HTTP, the client keeps a `Secure` cookie but never sends it back.
- Argon2id costs 64 MiB per hash: a test that hashes for real passes `Argon2PasswordHasher(CHEAPEST)` (`argon2.profiles`).

## Writing user journeys

- Download the Chromium of Playwright once, and again after each Playwright update: `pnpm e2e:install`.
- The journeys call the real API, which needs a Postgres server and uv: `docker compose up -d db` on a developer's machine, a Postgres service in the CI.
- `pnpm e2e` (`apps/web/playwright.config.ts`) empties the database `fanal_e2e`, next to the one of `docker compose` (`uv run fanal recreate-database`), migrates it, writes the demo in it (`uv run fanal seed`), and starts the API on it on port 8010. It then builds the web app for that API, serves the build with `vite preview` on port 4180, and runs `apps/web/e2e/*.spec.ts` in a desktop Chrome window, where the sidebar shows. It fails when a port is taken rather than test another app. Vitest leaves the `e2e` folder out.
- `E2E_DATABASE_URL` points the journeys to another Postgres server: the name of its database must end with `_e2e`, since the run empties it (`apps/web/e2e/servers.ts`).
- Each run starts from a database that holds the demo alone, which `e2e/demo.spec.ts` opens with « Essayer la démo ». The setup project (`e2e/account.setup.ts`) signs up the account of the navigation journeys, `NAVIGATION_ACCOUNT` (`e2e/constants.ts`), through the API, then the other projects run. No journey signs up an address of `@maisonlumen.fr`, which the seed owns: it would delete the account. A journey signs up an account of its own when it needs a workspace that no other journey reads or changes (account deletion, drafts, profile, publishing, review, roles). The API of the journeys accepts 50 sign-ups an hour from one address (`SIGNUPS_PER_HOUR`), instead of the 5 of production: they all come from the loopback, and an accepted invitation counts as one.
- A journey of a signed-in page opens its own session first with `signInThroughApi({ page, account })` (`e2e/utils.ts`): the context of the page receives the cookie of the refresh token, and the app restores the session at its first page. Never share a session between journeys, such as with a `storageState`: a refresh token that comes back once replaced closes every session of the account.
- `publishing.spec.ts` runs the jobs of the queue that are due, as Cloud Scheduler does online, with `dispatchDueJobs()` (`e2e/queue.ts`), that is `uv run fanal dispatch` on the database of the journeys: the Simulator publishes the post sent at once, which the calendar then shows as « Publiée ».
- `review.spec.ts` reads the link of the invitation e-mail in the logs of the same command (`findInvitationPath({ output, email })`): an admin invites an editor whose posts go through a review, the editor creates their account from the link in a browser context of their own, then submits a post that the admin approves, and the e-mail of the decision leaves. It runs alone in the `review` project, once the others are done: the dispatch of the publishing journey would otherwise send its e-mails first, and they would never reach its own output. `roles.spec.ts` reads its invitation the same way: an admin invites a viewer, who creates their account, then makes them an editor from the team; the editor at last deletes their account, and the admin finds their draft « par un ancien membre ». It runs alone in the `roles` project, after the `review` project, so that each journey takes its own e-mails.
- The production build holds no API mocks.
- Journeys assert the French copy of the mockups word for word, gathered in `e2e/constants.ts`.
- The helpers of `e2e/utils.ts` find the visible navigation (`getNavigation(page)`) and its current entries (`getCurrentEntries(page)`), and wait for a page to show (`expectPageShown({ page, destination })`).
- `responsive.spec.ts` goes through the navigations of a phone (390 × 844) and of a tablet held upright (834 × 1194), the sizes of the mockups, in the Chromium of the desktop project with the window of that size (`test.use({ viewport })`): each page shows without a horizontal scroll.
- `dialogs.spec.ts` checks what jsdom cannot: behind an open dialog, the wheel leaves the page where it was (`html:has(dialog:modal)` of `packages/ui/src/styles/global.css.ts`), and it scrolls again once the dialog closes.
- Check a page with axe through `findAxeViolations(page)`: it runs on the whole document, contrast and landmarks included, and lists the violations: expect an empty list.
- A journey gets no second try: fix one that fails now and then. A failure keeps its trace and screenshot in `apps/web/test-results/`; open the report with `pnpm --filter @fanal/web exec playwright show-report`.

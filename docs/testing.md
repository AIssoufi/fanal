# Tests

## Where they live

| Scope                   | Tools                               | Location and naming                                    | Command         |
| ----------------------- | ----------------------------------- | ------------------------------------------------------ | --------------- |
| Web components and code | Vitest, Testing Library, jsdom, MSW | Next to the code: `App/App.test.tsx`                   | `pnpm test`     |
| Web pages accessibility | Vitest, axe-core, jsdom             | In the page test: `findAxeViolations(container)`       | `pnpm test`     |
| UI kit stories          | Vitest, axe-core, jsdom             | `packages/ui/src/test/stories.a11y.test.tsx`           | `pnpm test`     |
| API                     | pytest, FastAPI `TestClient`        | `apps/api/tests/`, mirroring `src/fanal/`: `test_*.py` | `pnpm api:test` |
| API with the database   | pytest, Postgres of `DATABASE_URL`  | `apps/api/tests/`, marked `database`                   | `pnpm api:test` |
| User journeys           | Playwright, axe-core, Chromium      | `apps/web/e2e/`: `navigation.spec.ts`                  | `pnpm e2e`      |

The root `vitest.config.ts` runs every workspace as a Vitest project, each with its own config.

Every Storybook story is rendered and checked with axe: a new story is covered without any extra test. jsdom computes no colors, so contrast is checked in Storybook's accessibility panel and in the user journeys, which run in a real browser.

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
- The mocks of `/auth` know the demo account (`DEMO_ACCOUNT`, `mocks/auth/constants.ts`). Sign the app in without the API with `openTestSession({ accessToken, expiresInMs })`, sign the mocks in alone with `signInOnMocks()`, as after a reload, and count the renewals with `countRefreshRequests()`, all in `apps/web/src/test/session.ts`. The session of the app and the accounts of the mocks are reset after each test.
- A component or a hook that reads or changes data needs a query client: pass `{ wrapper: createQueryWrapper() }` to `render` or `renderHook` (`apps/web/src/test/query.tsx`). `renderApp` and `renderWithRouter` give one already. Its failed reads are tried again without waiting.
- Start a change (mutation) with `startChange({ queryClient, send })`: it waits while offline, like a change made on a screen, and its promise settles once the API saves or refuses it.
- Timers (toasts, automatic tries) run with `vi.useFakeTimers()` and `vi.advanceTimersByTime()` inside `act()`. To reach the server error page in `App.test.tsx`, add a page title to `brokenPages`: that placeholder page then throws. To have a page read the API instead, add its title to `readingPages`: it then reads the health of the API, which a handler can answer with an error.
- jsdom has no modal dialogs: `packages/ui/src/test/setup.ts` stands in for `showModal()` and `close()`. To test Escape, fire a cancelable `cancel` event on the dialog.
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
- `pnpm e2e` builds the web app, serves the build with `vite preview` on port 4180, and runs `apps/web/e2e/*.spec.ts` in a desktop Chrome window, where the sidebar shows (`apps/web/playwright.config.ts`). It fails when the port is taken rather than test another app. Vitest leaves the `e2e` folder out.
- The production build holds no API mocks: no page reads the API on load yet. A journey that needs data will reach the real API.
- Journeys assert the French copy of the mockups word for word, gathered in `e2e/constants.ts`.
- The helpers of `e2e/utils.ts` find the visible navigation (`getNavigation(page)`) and its current entries (`getCurrentEntries(page)`), and wait for a page to show (`expectPageShown({ page, destination })`).
- Check a page with axe through `findAxeViolations(page)`: it runs on the whole document, contrast and landmarks included, and lists the violations: expect an empty list.
- A journey gets no second try: fix one that fails now and then. A failure keeps its trace and screenshot in `apps/web/test-results/`; open the report with `pnpm --filter @fanal/web exec playwright show-report`.
